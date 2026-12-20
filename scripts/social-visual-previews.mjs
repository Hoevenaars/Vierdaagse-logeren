import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { renderPreviewVariant } from '../packages/social-engine/src/preview-variants.mjs';

const outDir = process.argv[2] || '/tmp/vl-previews';
mkdirSync(outDir, { recursive: true });

const walkerPhoto = process.argv[3] || '/tmp/vl-preview-photos/nijmegen.jpg';
const providerPhoto = process.argv[4] || '/tmp/vl-preview-photos/slaapkamer.jpg';

const posts = [
  {
    id: '01-wandelaars-cinematic',
    audience: 'walker',
    variant: 'cinematic',
    photo: walkerPhoto,
    headline: 'Vierdaagse lopen?\nWaar slaap jij?',
    support: '',
    cta: 'Vind jouw verblijf',
    focusX: 0.52,
    focusY: 0.42,
  },
  {
    id: '02-wandelaars-editorial',
    audience: 'walker',
    variant: 'editorial',
    photo: walkerPhoto,
    headline: 'Vierdaagse lopen?\nWaar slaap jij?',
    support: '',
    cta: 'Vind jouw verblijf',
    focusX: 0.52,
    focusY: 0.4,
  },
  {
    id: '03-aanbieders-cinematic',
    audience: 'provider',
    variant: 'cinematic',
    photo: providerPhoto,
    headline: 'Jouw accommodatie.\nHun Vierdaagse.',
    support: '',
    cta: 'Meld je accommodatie aan',
    focusX: 0.5,
    focusY: 0.48,
  },
  {
    id: '04-aanbieders-editorial',
    audience: 'provider',
    variant: 'editorial',
    photo: providerPhoto,
    headline: 'Jouw accommodatie.\nHun Vierdaagse.',
    support: '',
    cta: 'Meld je accommodatie aan',
    focusX: 0.5,
    focusY: 0.46,
  },
];

const report = [];
for (const post of posts) {
  const out = join(outDir, `${post.id}.png`);
  const gate = await renderPreviewVariant({ ...post, out });
  report.push({ id: post.id, ...gate });
  console.log(post.id, gate.ok, gate.headlineContrast, gate.scale);
}

const cellW = 420;
const gap = 24;
const thumbs = [];
for (const post of posts) {
  const buffer = await sharp(join(outDir, `${post.id}.png`)).resize({ width: cellW }).png().toBuffer();
  const meta = await sharp(buffer).metadata();
  thumbs.push({ buffer, height: meta.height });
}
const sheetW = cellW * 4 + gap * 5;
const sheetH = Math.max(...thumbs.map((thumb) => thumb.height)) + gap * 2;
await sharp({ create: { width: sheetW, height: sheetH, channels: 3, background: '#d9d2c0' } })
  .composite(thumbs.map((thumb, index) => ({
    input: thumb.buffer,
    left: gap + index * (cellW + gap),
    top: gap,
  })))
  .png()
  .toFile(join(outDir, 'contact-sheet.png'));

const mobileW = 390;
const quarterW = Math.round(1080 * 0.25);
for (const post of posts) {
  await sharp(join(outDir, `${post.id}.png`)).resize({ width: mobileW }).png().toFile(join(outDir, `${post.id}-mobile.png`));
  await sharp(join(outDir, `${post.id}.png`)).resize({ width: quarterW }).png().toFile(join(outDir, `${post.id}-25.png`));
}
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
