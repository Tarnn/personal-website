import { mkdirSync } from 'node:fs';

import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:3001';
const OUT = process.env.OUT || 'screenshots';
mkdirSync(OUT, { recursive: true });

const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
];

const themes = process.env.TOD
  ? [process.env.TOD]
  : ['morning', 'golden', 'night'];

// WebGL needs a GPU or SwiftShader in headless Chromium. CHROME_EXECUTABLE /
// CHROMIUM_PATH lets this run against a preinstalled browser in CI containers.
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_EXECUTABLE || process.env.CHROMIUM_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
let totalErrors = 0;

for (const theme of themes) {
  for (const vp of viewports) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
      colorScheme: theme === 'morning' ? 'light' : 'dark',
      // Reduced motion switches the meadow to render-on-demand so scripted
      // scrolling stays responsive under software WebGL.
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();

    const errors = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));

    // Force the time of day before load (see TOD_INIT_SCRIPT)
    await page.addInitScript((t) => {
      localStorage.setItem('tod', t);
    }, theme);

    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Scroll through the whole page to trigger all lazy images & reveals
    await page.evaluate(async () => {
      const step = Math.round(window.innerHeight * 0.6);
      for (let y = 0; y <= document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 180));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(600);

    const tag = `${theme}-${vp.name}`;
    await page.screenshot({
      path: `${OUT}/${tag}-full.png`,
      fullPage: true,
    });

    // Per-section captures covering hero + all 7 chapters
    for (const id of [
      'top',
      'about',
      'skills',
      'experience',
      'studio',
      'projects',
      'testimonials',
      'contact',
    ]) {
      const el = await page.$(`#${id}`);
      if (el) {
        await el.scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
        await el.screenshot({ path: `${OUT}/${tag}-${id}.png` }).catch(() => {});
      }
    }

    if (errors.length) {
      totalErrors += errors.length;
      console.log(`\n[${tag}] ${errors.length} console error(s):`);
      errors.slice(0, 8).forEach((e) => console.log('   - ' + e));
    } else {
      console.log(`[${tag}] OK — no console errors`);
    }

    await ctx.close();
  }
}

await browser.close();
console.log(`\nDone. Total console errors: ${totalErrors}. Shots in ./${OUT}`);
