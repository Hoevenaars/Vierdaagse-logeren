import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  createBatch,
  importImage,
  importTexts,
  processBatch,
} from '../packages/social-engine/src/batch.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { planSlots } from '../packages/social-engine/src/planner.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';

function formatAmsterdam(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('nl-NL', {
    timeZone: 'Europe/Amsterdam',
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

const photoDir = process.argv[2] || '/tmp/vl-batch-photos';
const outDir = process.argv[3] || '/tmp/vl-batch-v22';
mkdirSync(outDir, { recursive: true });
process.env.SOCIAL_STORE_PATH = join(outDir, 'store.json');
process.env.SOCIAL_MEDIA_ROOT = join(outDir, 'media');
writeState(emptyState());

const credits = JSON.parse(readFileSync(join(photoDir, 'credits.json'), 'utf8'));
const state = emptyState();
const batch = createBatch(state, {
  title: 'V2.2 testbatch',
  periodStart: '2027-01-04',
  periodEnd: '2027-01-29',
  requestedCount: 20,
  walkerShare: 3,
  providerShare: 2,
  sourceMode: 'combined',
  language: 'nl',
  platformMode: 'instagram',
});

for (const credit of credits) {
  const provider = /provider|hotel|room|Belvoir|Keizer|Credible|Valk|Sionshof/i.test(`${credit.file} ${credit.title}`);
  importImage(state, batch.id, {
    filename: credit.file,
    mime: 'image/jpeg',
    buffer: readFileSync(join(photoDir, credit.file)),
    rightsConfirmed: true,
    audience: provider ? 'provider' : 'walker',
    tags: provider ? ['hotel', 'kamer', 'accommodatie'] : ['wandelen', 'vierdaagse', 'nijmegen'],
    focusX: 0.5,
    focusY: 0.46,
  });
}

importTexts(state, batch.id, [
  { body: 'Wandelaars zoeken een slaapplek rond Nijmegen. Kijk naar route en bereikbaarheid.', audience: 'walker', tags: ['wandelen'] },
  { body: 'Een rustige nacht helpt om de volgende wandeldag goed te beginnen.', audience: 'walker', tags: ['wandelen'] },
  { body: 'Campings, hotels en particuliere adressen zijn verschillende soorten verblijf.', audience: 'walker', tags: ['camping'] },
  { body: 'Vergelijk eerst het type accommodatie en daarna de ligging ten opzichte van de route.', audience: 'walker', tags: ['overnachten'] },
  { body: 'Internationale lopers kunnen dezelfde zoekstappen gebruiken als Nederlandse wandelaars.', audience: 'walker', tags: ['wandelen'] },
  { body: 'Aanbieders kunnen een kamer, huis of campingplek aanbieden aan wandelaars.', audience: 'provider', tags: ['hotel'] },
  { body: 'Een duidelijke omschrijving helpt wandelaars om een passende slaapplek te vinden.', audience: 'provider', tags: ['accommodatie'] },
  { body: 'Particuliere verhuurders kunnen hun accommodatie aanmelden via VierdaagseLogeren.nl.', audience: 'provider', tags: ['verhuur'] },
  { body: 'Hotels en B&B’s kunnen wandelaars ontvangen tijdens de Vierdaagse.', audience: 'provider', tags: ['hotel'] },
  { body: 'Meld je accommodatie aan als je wandelaars wilt ontvangen.', audience: 'provider', tags: ['aanbieden'] },
]);

const processed = processBatch(state, batch.id);
writeState(state);
const slots = planSlots(batch.periodStart, batch.periodEnd, processed.posts.length);
const report = [];
for (const [index, post] of processed.posts.entries()) {
  const credit = credits.find((row) => row.file === post.photoFilename);
  const filename = `${String(index + 1).padStart(2, '0')}-${post.audience}-${post.variant}.png`;
  if (post.visualGate?.ok) copyFileSync(post.renderPath, join(outDir, filename));
  report.push({
    n: index + 1,
    file: filename,
    audience: post.audience,
    variant: post.variant,
    platform: post.platforms[0],
    status: post.status,
    headline: post.headline,
    visualCta: post.visualCta,
    caption: post.caption,
    source: post.sources,
    photo: post.photoFilename,
    photoRights: credit || null,
    websiteUrl: post.websiteUrl,
    ownerText: post.ownerText,
    warnings: post.warnings,
    visualGate: post.visualGate,
    proposedDate: slots[index] || null,
    scheduledAt: post.scheduledAt,
  });
}

const cellW = 216;
const gap = 12;
const thumbs = [];
for (const row of report.filter((item) => item.visualGate?.ok)) {
  const buffer = await sharp(join(outDir, row.file)).resize({ width: cellW }).png().toBuffer();
  const meta = await sharp(buffer).metadata();
  thumbs.push({ buffer, height: meta.height });
}
const cols = 5;
const rows = Math.ceil(thumbs.length / cols);
const cellH = Math.max(...thumbs.map((thumb) => thumb.height));
await sharp({
  create: {
    width: cols * cellW + (cols + 1) * gap,
    height: rows * cellH + (rows + 1) * gap,
    channels: 3,
    background: '#d9d2c0',
  },
}).composite(thumbs.map((thumb, index) => ({
  input: thumb.buffer,
  left: gap + (index % cols) * (cellW + gap),
  top: gap + Math.floor(index / cols) * (cellH + gap),
}))).png().toFile(join(outDir, 'contact-sheet.png'));

writeFileSync(join(outDir, 'report.json'), JSON.stringify({
  batch: { id: batch.id, status: processed.batch.status, missing: processed.batch.missing },
  posts: report,
}, null, 2));

const calendar = [
  '# Contentkalender V2.2 testbatch',
  '',
  'Voorgestelde data. Niets is goedgekeurd, ingepland of gepubliceerd.',
  '',
  '| # | Voorgestelde datum | Doelgroep | Template | Platform | Kop | Bron |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...report.map((row) => `| ${row.n} | ${formatAmsterdam(row.proposedDate)} | ${row.audience} | ${row.variant} | ${row.platform} | ${row.headline.replace(/\n/g, ' / ')} | ${row.websiteUrl || row.photo} |`),
  '',
].join('\n');
writeFileSync(join(outDir, 'calendar.md'), calendar);
console.log(processed.posts.length, processed.batch.status, processed.batch.missing);
for (const row of report) {
  console.log(row.n, row.status, row.audience, row.variant, row.visualGate?.ok, row.visualGate?.headlineContrast, row.headline.replace(/\n/g, ' / '));
}
