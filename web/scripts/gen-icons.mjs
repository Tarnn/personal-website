// Rasterize the brand mark into the favicon PNG/ICO set. Source of truth is
// public/favicon/favicon.svg: the streamlined TK ligature (see
// src/components/ui/monogram.tsx) on a golden-hour sun-disc tile (64x64).
//
//   node scripts/gen-icons.mjs
import { readFile, writeFile } from 'node:fs/promises';
import pngToIco from 'png-to-ico';
import sharp from 'sharp';

const DIR = 'public/favicon';
const source = await readFile(`${DIR}/favicon.svg`, 'utf8');

if (!source.includes('id="tile"') || !source.includes('id="mark"')) {
  throw new Error('favicon.svg is missing required id="tile" or id="mark"');
}

// Round sun-disc tile with transparent corners for browser tabs and `any` icons.
const round = Buffer.from(source);

// Full-bleed square for OS icons (the OS applies its own mask); strips the
// circular specular rim and `scale` keeps the mark inside maskable safe zones.
function bleed(scale) {
  let svg = source
    .replace(
      /<circle id="tile"[^>]*\/>/,
      '<rect id="tile" width="64" height="64" fill="url(#g)"/>',
    )
    .replace(/\s*<circle id="rim"[^>]*\/>/, '');

  if (scale !== 1) {
    svg = svg.replace(
      /(<g id="mark"[\s\S]*?<\/g>)/,
      `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)">$1</g>`,
    );
  }

  return Buffer.from(svg);
}

const png = (svg, size, { opaque = false } = {}) => {
  const density = Math.max(144, Math.ceil((72 * size * 2) / 64));
  let img = sharp(svg, { density }).resize(size, size);
  if (opaque) {
    img = img.flatten({ background: '#DF636E' });
  }
  return img.png({ compressionLevel: 9 }).toBuffer();
};

const files = {
  'favicon-96x96.png': [round, 96, false],
  'apple-touch-icon.png': [bleed(1), 180, true],
  'web-app-manifest-192x192.png': [round, 192, false],
  'web-app-manifest-512x512.png': [round, 512, false],
  'web-app-manifest-192x192-maskable.png': [bleed(0.9), 192, true],
  'web-app-manifest-512x512-maskable.png': [bleed(0.9), 512, true],
};

for (const [name, [svg, size, opaque]] of Object.entries(files)) {
  await writeFile(`${DIR}/${name}`, await png(svg, size, { opaque }));
  process.stdout.write(`wrote ${name}\n`);
}

const ico = await pngToIco(
  await Promise.all([16, 32, 48].map((s) => png(round, s))),
);
await writeFile(`${DIR}/favicon.ico`, ico);
process.stdout.write('wrote favicon.ico\n');
