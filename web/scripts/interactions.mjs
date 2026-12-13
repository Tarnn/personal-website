import { chromium } from 'playwright';

const BASE = process.env.BASE_URL || 'http://localhost:3001';
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_EXECUTABLE || process.env.CHROMIUM_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

let pass = 0;
let fail = 0;
const check = (name, ok) => {
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  ok ? pass++ : fail++;
};

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

// 1. Hero h1 and CTAs are immediately visible
const h1Text = await page.locator('#top h1').innerText();
check('Hero headline renders Taranjit Kang', /Taranjit\s+Kang/i.test(h1Text));

// 2. Skills WCAG 2.2.2 Pause/Play toggle pauses marquee tracks
await page.locator('#skills').scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
const pauseBtn = page.locator('#skills button[aria-pressed]').first();
await pauseBtn.click();
await page.waitForTimeout(150);
check(
  'Skills Pause/Play toggle sets aria-pressed="true"',
  (await pauseBtn.getAttribute('aria-pressed')) === 'true',
);
await pauseBtn.click();

// 3. Experience tab switch updates panel visual (Intuit -> RBC) and opens lightbox
await page.locator('#experience').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.locator('#experience [role="tab"]:has-text("Intuit")').click();
await page.waitForTimeout(400);
const firstImg = await page
  .locator('#experience [role="tabpanel"] img[alt$="product"]')
  .first()
  .getAttribute('src');
await page.locator('#experience [role="tabpanel"] button[aria-haspopup="dialog"]').first().click();
await page.waitForTimeout(200);
const dialogOpen = (await page.locator('dialog[open]').count()) === 1;
check('Experience screenshot opens native modal <dialog>', dialogOpen);
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

await page
  .locator('#experience [role="tab"]:has-text("Royal Bank of Canada")')
  .click();
await page.waitForTimeout(400);
const secondImg = await page
  .locator('#experience [role="tabpanel"] img[alt$="product"]')
  .first()
  .getAttribute('src');
check(
  'Experience tab switches employer visual',
  !!firstImg && firstImg !== secondImg,
);

// 3b. Adobe role displays editorial highlight card
await page.locator('#experience [role="tab"]:has-text("Adobe")').click();
await page.waitForTimeout(400);
const adobeText = await page.locator('#experience [role="tabpanel"]').innerText();
check('Adobe role shows highlight card', /Unified Platform/.test(adobeText));

// 4. Time-of-day toggle cycles data-tod attribute
const todBefore = await page.locator('html').getAttribute('data-tod');
await page.locator('[data-theme-toggle]').first().click();
await page.waitForTimeout(700);
const todAfter = await page.locator('html').getAttribute('data-tod');
check('Time-of-day toggle updates data-tod', todBefore !== todAfter);

// 5. Language switcher re-renders French navigation (cookie + router.refresh)
await page.locator('header button[aria-haspopup="listbox"]').first().click();
await page.waitForTimeout(250);
await page.locator('button[role="option"]:has-text("Français")').click();
await page.waitForTimeout(1000);
const navText = await page.locator('header nav').first().innerText();
check(
  `Language switch renders French nav (${JSON.stringify(navText.replace(/\n/g, ' '))})`,
  /Compétences|Expérience|propos/.test(navText),
);

console.log(`\n${pass} passed, ${fail} failed. pageerrors: ${errors.length}`);
errors.slice(0, 5).forEach((e) => console.log('  ! ' + e));
await browser.close();
process.exit(fail ? 1 : 0);
