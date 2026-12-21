import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  createBatch,
  importImage,
  processBatch,
  recordRightsAudit,
} from '../packages/social-engine/src/batch.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';

const PHOTOS = [
  {
    file: 'skyline-nijmegen.jpg',
    tags: ['nijmegen', 'stad', 'skyline', 'brug'],
    audit: {
      status: 'verified',
      flag: null,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Riverscape_with_the_skyline_of_Nijmegen.jpg',
      rightsHolder: 'Cultureel Gelderland',
      license: 'CC0',
      evidence: 'Commons API en SHA-1 e5bcf0dfc4edc5ccedd73d4621b9712ca24361e8, 20 december 2026.',
      fileIdentityConfirmed: true,
      commercialUse: true,
      modificationAllowed: true,
      attributionRequired: false,
      attributionSatisfied: true,
      shareAlikeRequired: false,
      shareAlikeSatisfied: true,
      recognizablePeople: false,
      portraitClearance: true,
      verifiedAt: '2026-12-20',
    },
  },
  {
    file: 'waalbrug-cc0.jpg',
    tags: ['brug', 'bereikbaarheid'],
    audit: {
      status: 'verified',
      flag: null,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Waalbrug_te_Nijmegen,_Bestanddeelnr_900-8010.jpg',
      rightsHolder: 'Fotograaf Onbekend / Anefo',
      license: 'CC0',
      evidence: 'Commons API en SHA-1 34211417685cc2e8210b5be74be54f4757be7d3f, 20 december 2026.',
      fileIdentityConfirmed: true,
      commercialUse: true,
      modificationAllowed: true,
      attributionRequired: false,
      attributionSatisfied: true,
      shareAlikeRequired: false,
      shareAlikeSatisfied: true,
      recognizablePeople: false,
      portraitClearance: true,
      verifiedAt: '2026-12-20',
    },
  },
  {
    file: 'tent-cc0.jpg',
    tags: ['camping', 'tent'],
    audit: {
      status: 'verified',
      flag: null,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Camping_tent_on_tarp.jpg',
      rightsHolder: 'Eden Aviv',
      license: 'CC0',
      evidence: 'Commons API en SHA-1 11b46a5b90d385a694e20c3dc9964d24a9b1d8c6, 20 december 2026.',
      fileIdentityConfirmed: true,
      commercialUse: true,
      modificationAllowed: true,
      attributionRequired: false,
      attributionSatisfied: true,
      shareAlikeRequired: false,
      shareAlikeSatisfied: true,
      recognizablePeople: false,
      portraitClearance: true,
      verifiedAt: '2026-12-20',
    },
  },
  {
    file: 'room-cc0-a.jpg',
    tags: ['kamer', 'interieur'],
    locality: 'generic',
    audit: {
      status: 'verified',
      flag: null,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_2.jpg',
      rightsHolder: 'Kurt Kaiser',
      license: 'CC0',
      evidence: 'Commons API en SHA-1 ab89130eb9b1b12d0598a879fcf66322519bcb3b, 20 december 2026.',
      fileIdentityConfirmed: true,
      commercialUse: true,
      modificationAllowed: true,
      attributionRequired: false,
      attributionSatisfied: true,
      shareAlikeRequired: false,
      shareAlikeSatisfied: true,
      recognizablePeople: false,
      portraitClearance: true,
      verifiedAt: '2026-12-20',
    },
  },
  {
    file: 'room-cc0-b.jpg',
    tags: ['kamer', 'interieur'],
    locality: 'generic',
    audit: {
      status: 'verified',
      flag: null,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_4.jpg',
      rightsHolder: 'Kurt Kaiser',
      license: 'CC0',
      evidence: 'Commons API en SHA-1 e1deb23de4db8c79d76550fd6aa61bb65abed35b, 20 december 2026.',
      fileIdentityConfirmed: true,
      commercialUse: true,
      modificationAllowed: true,
      attributionRequired: false,
      attributionSatisfied: true,
      shareAlikeRequired: false,
      shareAlikeSatisfied: true,
      recognizablePeople: false,
      portraitClearance: true,
      verifiedAt: '2026-12-20',
    },
  },
  {
    file: 'heumensoord-ingang-werk.jpg',
    tags: ['vierdaagse', 'nijmegen', 'bereikbaarheid'],
    audit: {
      status: 'verified',
      flag: null,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kamp_Heumensoord._Nijmeegse_Vierdaagse_2024_Ingang._Nijmegen._Provincie_Gelderland.jpg',
      rightsHolder: 'Roger Veringmeier',
      license: 'CC BY 4.0',
      evidence: 'Origineel Commons SHA-1 5e9330462a9de2ba413bc3332f0206a3bb33183e, gecontroleerd op 20 december 2026. Werkbestand is een verkleinde kopie van dat origineel.',
      fileIdentityConfirmed: true,
      commercialUse: true,
      modificationAllowed: true,
      attributionRequired: true,
      attributionSatisfied: true,
      attributionText: 'Foto: Kamp Heumensoord, Roger Veringmeier, CC BY 4.0, via Wikimedia Commons.',
      shareAlikeRequired: false,
      shareAlikeSatisfied: true,
      recognizablePeople: false,
      portraitClearance: true,
      verifiedAt: '2026-12-20',
    },
  },
];

const photoDir = process.argv[2] || '/tmp/vl-v25-photos';
const outDir = process.argv[3] || '/tmp/vl-batch-v26';
mkdirSync(outDir, { recursive: true });
process.env.SOCIAL_STORE_PATH = join(outDir, 'store.json');
process.env.SOCIAL_MEDIA_ROOT = join(outDir, 'media');
writeState(emptyState());

const state = emptyState();
const batch = createBatch(state, {
  title: 'V2.6 gemengde kalender',
  periodStart: '2027-01-04',
  periodEnd: '2027-01-29',
  requestedCount: 20,
  walkerShare: 3,
  providerShare: 2,
  sourceMode: 'website',
  language: 'nl',
  platformMode: 'instagram',
});

for (const photo of PHOTOS) {
  const imported = importImage(state, batch.id, {
    filename: photo.file,
    mime: 'image/jpeg',
    buffer: readFileSync(join(photoDir, photo.file)),
    rightsConfirmed: true,
    tags: photo.tags,
    focusX: 0.5,
    focusY: 0.46,
  });
  imported.media.locality = photo.locality || 'nijmegen';
  recordRightsAudit(state, imported.media.id, { ...photo.audit, fileHash: imported.media.hash }, 'owner');
}

const processed = processBatch(state, batch.id);
writeState(state);
const report = [];
for (const [index, post] of processed.posts.entries()) {
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  const filename = `${String(index + 1).padStart(2, '0')}-${post.format || 'photo'}-${post.audience}.png`;
  const usable = post.visualGate?.ok && (post.format === 'carousel' || post.format === 'graphic' || post.rightsAudit?.status === 'verified');
  if (usable) copyFileSync(post.renderPath, join(outDir, filename));
  if (post.format === 'carousel') {
    for (const slide of post.slides || []) {
      const slideName = `${String(index + 1).padStart(2, '0')}-slide-${slide.index + 1}.png`;
      if (slide.visualGate?.ok) copyFileSync(slide.renderPath, join(outDir, slideName));
    }
  }
  report.push({
    n: index + 1,
    file: usable ? filename : null,
    format: post.format,
    status: post.status,
    audience: post.audience,
    topicId: post.topicId,
    headline: post.headline,
    caption: post.caption,
    photo: post.photoFilename,
    sourceUrl: photo?.rightsAudit?.sourceUrl || post.websiteUrl || null,
    sources: post.sources,
    license: photo?.rightsAudit?.license || (post.format === 'photo' ? null : 'geen foto'),
    rightsStatus: post.format === 'photo' ? (photo?.rightsAudit?.status || 'needs_media') : 'not_required',
    credit: photo?.rightsAudit?.attributionRequired ? photo.rightsAudit.attributionText : 'geen',
    slides: (post.slides || []).map((slide) => ({ index: slide.index + 1, headline: slide.headline, body: slide.body, sourceUrl: slide.sourceUrl, reviewStatus: slide.reviewStatus })),
    relevance: post.photoRelevance,
    contentGate: post.contentGate,
  });
}

const thumbs = [];
for (const row of report.filter((item) => item.file)) {
  const buffer = await sharp(join(outDir, row.file)).resize({ width: 216 }).png().toBuffer();
  const meta = await sharp(buffer).metadata();
  thumbs.push({ buffer, height: meta.height });
}
if (thumbs.length) {
  const cols = Math.min(5, thumbs.length);
  const gap = 12;
  const rows = Math.ceil(thumbs.length / cols);
  const cellH = Math.max(...thumbs.map((thumb) => thumb.height));
  await sharp({
    create: {
      width: cols * 216 + (cols + 1) * gap,
      height: rows * cellH + (rows + 1) * gap,
      channels: 3,
      background: '#d9d2c0',
    },
  }).composite(thumbs.map((thumb, index) => ({
    input: thumb.buffer,
    left: gap + (index % cols) * (216 + gap),
    top: gap + Math.floor(index / cols) * (cellH + gap),
  }))).png().toFile(join(outDir, 'contact-sheet.png'));
}

writeFileSync(join(outDir, 'report.json'), JSON.stringify({ batch: processed.batch, posts: report }, null, 2));
console.log(processed.posts.length, processed.batch.status);
for (const row of report) {
  console.log(row.n, row.status, row.topicId, row.photo, row.rightsStatus, row.license, String(row.headline || '').replace(/\n/g, ' / '));
}
