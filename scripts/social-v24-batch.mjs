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

const BLOCKED = new Set(['walker-03.jpg', 'walker-04.jpg', 'provider-02.jpg', 'provider-03.jpg', 'provider-04.jpg', 'stay-01.jpg', 'extra-08.jpg', 'extra-03.jpg']);

const PHOTO_TAGS = {
  'walker-01.jpg': ['wandelen', 'vierdaagse', 'wandelaars'],
  'walker-02.jpg': ['wandelen', 'vierdaagse', 'wandelaars'],
  'provider-01.jpg': ['hotel', 'accommodatie', 'nijmegen'],
  'provider-04.jpg': ['kamer', 'interieur'],
  'info-01.jpg': ['nijmegen', 'brug', 'bereikbaarheid'],
  'info-02.jpg': ['nijmegen', 'bereikbaarheid'],
  'info-03.jpg': ['brug', 'bereikbaarheid'],
  'info-04.jpg': ['vierdaagse', 'wandelen', 'nijmegen'],
  'extra-01.jpg': ['hotel', 'accommodatie', 'nijmegen'],
  'extra-02.jpg': ['nijmegen', 'stad', 'skyline'],
  'extra-03.jpg': ['hotel', 'nijmegen'],
  'extra-04.jpg': ['hotel', 'accommodatie', 'nijmegen'],
  'extra-05.jpg': ['nijmegen', 'brug', 'skyline', 'stad'],
  'extra-06.jpg': ['nijmegen', 'omgeving', 'skyline'],
  'extra-07.jpg': ['nijmegen', 'omgeving'],
  'extra-08.jpg': ['kamer', 'interieur'],
  'stay-02.jpg': ['kamer', 'interieur'],
  'stay-03.jpg': ['kamer', 'interieur'],
  'stay-04.jpg': ['kamer', 'interieur'],
  'stay-05.jpg': ['kamer', 'interieur'],
  'stay-06.jpg': ['kamer', 'interieur'],
  'stay-07.jpg': ['camping', 'tent'],
};

const RIGHTS = {
  'stay-05.jpg': 'verified',
  'stay-06.jpg': 'verified',
  'extra-06.jpg': 'verified',
};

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
const outDir = process.argv[3] || '/tmp/vl-batch-v24';
mkdirSync(outDir, { recursive: true });
process.env.SOCIAL_STORE_PATH = join(outDir, 'store.json');
process.env.SOCIAL_MEDIA_ROOT = join(outDir, 'media');
writeState(emptyState());

const credits = JSON.parse(readFileSync(join(photoDir, 'credits.json'), 'utf8'));
const state = emptyState();
const batch = createBatch(state, {
  title: 'V2.4 kwaliteitsbatch',
  periodStart: '2027-01-04',
  periodEnd: '2027-01-29',
  requestedCount: 20,
  walkerShare: 3,
  providerShare: 2,
  sourceMode: 'website',
  language: 'nl',
  platformMode: 'instagram',
});

for (const credit of credits) {
  if (BLOCKED.has(credit.file) || !PHOTO_TAGS[credit.file]) continue;
  const tags = PHOTO_TAGS[credit.file];
  importImage(state, batch.id, {
    filename: credit.file,
    mime: 'image/jpeg',
    buffer: readFileSync(join(photoDir, credit.file)),
    rightsConfirmed: true,
    audience: tags.includes('kamer') || tags.includes('hotel') || tags.includes('camping') ? 'provider' : 'walker',
    tags,
    focusX: 0.5,
    focusY: 0.46,
  });
}

const processed = processBatch(state, batch.id);
writeState(state);
const reviewable = processed.posts.filter((post) => post.status === 'pending_review');
const slots = planSlots(batch.periodStart, batch.periodEnd, reviewable.length);
const report = [];
for (const [index, post] of processed.posts.entries()) {
  const credit = credits.find((row) => row.file === post.photoFilename);
  const filename = `${String(index + 1).padStart(2, '0')}-${post.audience}-${post.variant}.png`;
  if (post.visualGate?.ok) copyFileSync(post.renderPath, join(outDir, filename));
  const rightsStatus = post.photoFilename ? (RIGHTS[post.photoFilename] || 'review_required') : 'needs_media';
  report.push({
    n: index + 1,
    file: post.visualGate?.ok ? filename : null,
    audience: post.audience,
    variant: post.variant,
    platform: post.platforms[0],
    status: post.status,
    headline: post.headline,
    visualCta: post.visualCta,
    pillar: post.pillar,
    topicId: post.topicId,
    contentGate: post.contentGate,
    photoRelevance: post.photoRelevance,
    caption: post.caption,
    source: post.sources,
    photo: post.photoFilename,
    photoRights: credit || null,
    rightsStatus,
    websiteUrl: post.websiteUrl,
    warnings: post.warnings,
    visualGate: post.visualGate,
    proposedDate: post.status === 'pending_review' ? slots[reviewable.indexOf(post)] || null : null,
    scheduledAt: null,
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
const rows = Math.max(1, Math.ceil(thumbs.length / cols));
const cellH = Math.max(...thumbs.map((thumb) => thumb.height), 1);
if (thumbs.length) {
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
}

writeFileSync(join(outDir, 'report.json'), JSON.stringify({
  batch: { id: batch.id, status: processed.batch.status, missing: processed.batch.missing },
  posts: report,
}, null, 2));

const lines = [
  '# V2.4 batch ter goedkeuring',
  '',
  'Voorgestelde data. Niets is goedgekeurd, ingepland of gepubliceerd.',
  '',
];
for (const row of report) {
  lines.push(`## ${row.n}. ${String(row.headline || '').replace(/\n/g, ' / ')}`);
  lines.push('');
  lines.push(`- Status: ${row.status}`);
  lines.push(`- Doelgroep: ${row.audience}`);
  lines.push(`- Foto: ${row.photo || 'geen passende foto'}`);
  lines.push(`- Fotorechten: ${row.rightsStatus}`);
  lines.push(`- Kwaliteitscontrole: ${row.contentGate?.ok ? 'geslaagd' : (row.contentGate?.errors || []).join(' ') || row.status}`);
  lines.push(`- Voorgestelde datum: ${formatAmsterdam(row.proposedDate) || 'niet voorgesteld'}`);
  lines.push(`- Bron: ${row.websiteUrl || 'geen'}`);
  lines.push(`- Caption: ${row.caption || ''}`);
  lines.push('');
}
writeFileSync(join(outDir, 'review.md'), lines.join('\n'));
console.log(processed.posts.length, processed.batch.status, processed.batch.missing);
for (const row of report) {
  console.log(row.n, row.status, row.audience, row.topicId, row.photo, row.rightsStatus, row.contentGate?.ok, String(row.headline || '').replace(/\n/g, ' / '));
}
