import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { renderSocialVisual } from '../packages/social-engine/src/visual-engine.mjs';

const logo = new URL('../public/brand/logo-horizontal.png', import.meta.url).pathname;
const outDir = process.argv[2] || '/tmp/vl-accept';
mkdirSync(outDir, { recursive: true });

const examples = [
  { id: '01-wandelaar-portret', audience: 'walker', photo: '/tmp/vl-photos/walker-01.jpg', width: 1080, height: 1350, headline: 'Wandelen bij Nijmegen', support: 'Een slaapplek dicht bij de route.', cta: 'Vergelijk campings', focusX: 0.52, focusY: 0.58 },
  { id: '02-wandelaar-vierkant', audience: 'walker', photo: '/tmp/vl-photos/walker-02.jpg', width: 1080, height: 1080, headline: 'Samen onderweg', support: 'De route vraagt om een rustige nacht.', cta: 'Vergelijk campings', focusX: 0.62, focusY: 0.48 },
  { id: '03-wandelaar-facebook', audience: 'walker', photo: '/tmp/vl-photos/walker-03.jpg', width: 1200, height: 630, headline: 'Onderweg naar de finish', support: '', cta: 'Vergelijk campings', focusX: 0.48, focusY: 0.55 },
  { id: '04-wandelaar-lange-kop', audience: 'walker', photo: '/tmp/vl-photos/walker-04.jpg', width: 1080, height: 1350, headline: 'Een slaapplek na een lange wandeldag', support: 'Kijk naar route en bereikbaarheid.', cta: 'Vergelijk campings', focusX: 0.55, focusY: 0.42 },
  { id: '05-aanbieder-portret', audience: 'provider', photo: '/tmp/vl-photos/provider-04.jpg', width: 1080, height: 1350, headline: 'Bied je slaapplek aan', support: 'Voor wandelaars rond Nijmegen.', cta: 'Aanmelden als aanbieder', focusX: 0.5, focusY: 0.46 },
  { id: '06-aanbieder-facebook', audience: 'provider', photo: '/tmp/vl-photos/provider-01.jpg', width: 1200, height: 630, headline: 'Slaapplek aanbieden', support: 'Meld je accommodatie aan.', cta: 'Aanmelden als aanbieder', focusX: 0.5, focusY: 0.55 },
  { id: '07-aanbieder-vierkant', audience: 'provider', photo: '/tmp/vl-photos/provider-02.jpg', width: 1080, height: 1080, headline: 'Your room for walkers', support: 'A quiet place after the route.', cta: 'List your stay', focusX: 0.48, focusY: 0.5 },
  { id: '08-aanbieder-ontbijt', audience: 'provider', photo: '/tmp/vl-photos/provider-03.jpg', width: 1080, height: 1350, headline: 'Gastvrijheid aanbieden', support: 'Een goed begin van de wandeldag.', cta: 'Aanmelden als aanbieder', focusX: 0.5, focusY: 0.48 },
  { id: '09-info-portret', audience: 'informative', photo: '/tmp/vl-photos/info-01.jpg', width: 1080, height: 1350, headline: 'Waar let je op bij overnachten?', support: 'Kijk naar route, rust en bereikbaarheid.', cta: 'Lees verder op de site', focusX: 0.5, focusY: 0.42 },
  { id: '10-info-vierkant', audience: 'informative', photo: '/tmp/vl-photos/info-02.jpg', width: 1080, height: 1080, headline: 'Van start bij Heumensoord', support: 'Praktische tips voor de eerste dag.', cta: 'Lees verder op de site', focusX: 0.5, focusY: 0.4 },
  { id: '11-info-facebook', audience: 'informative', photo: '/tmp/vl-photos/info-03.jpg', width: 1200, height: 630, headline: 'Über die Pontonbrücke', support: 'Kurze Tipps für den Weg.', cta: 'Weiterlesen', focusX: 0.42, focusY: 0.48 },
  { id: '12-info-intocht', audience: 'informative', photo: '/tmp/vl-photos/info-04.jpg', width: 1080, height: 1350, headline: 'Na de finish in Nijmegen', support: 'Plan de terugreis en de overnachting.', cta: 'Lees verder op de site', focusX: 0.5, focusY: 0.45 },
];

const report = [];
for (const example of examples) {
  const out = join(outDir, `${example.id}.png`);
  const gate = await renderSocialVisual({
    ...example,
    logo,
    out,
    template: example.audience,
    rightsConfirmed: true,
  });
  report.push({ id: example.id, ok: gate.ok, errors: gate.errors || [], contrast: gate.headlineContrast, format: `${example.width}x${example.height}` });
  console.log(example.id, gate.ok, gate.errors || [], gate.headlineContrast);
}

const cellW = 320;
const gap = 16;
const thumbs = [];
for (const example of examples) {
  const buffer = await sharp(join(outDir, `${example.id}.png`)).resize({ width: cellW }).png().toBuffer();
  const meta = await sharp(buffer).metadata();
  thumbs.push({ buffer, height: meta.height });
}
const rowHeights = [0, 1, 2].map((row) => Math.max(...thumbs.slice(row * 4, row * 4 + 4).map((thumb) => thumb.height)));
const sheetH = rowHeights.reduce((sum, value) => sum + value, 0) + gap * 4;
const sheetW = cellW * 4 + gap * 5;
const placements = [];
let top = gap;
for (let row = 0; row < 3; row += 1) {
  for (let col = 0; col < 4; col += 1) {
    const thumb = thumbs[row * 4 + col];
    placements.push({ input: thumb.buffer, left: gap + col * (cellW + gap), top });
  }
  top += rowHeights[row] + gap;
}
await sharp({ create: { width: sheetW, height: sheetH, channels: 3, background: '#d9d2c0' } })
  .composite(placements)
  .png()
  .toFile(join(outDir, 'contact-sheet.png'));
writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
if (report.some((row) => !row.ok)) process.exitCode = 1;
