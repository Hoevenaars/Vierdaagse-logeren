import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  approveBatchPost,
  approveBatchPosts,
  reviewCarouselSlide,
  createBatch,
  importImage,
  importTexts,
  processBatch,
  recordRightsAudit,
  scheduleBatch,
} from '../packages/social-engine/src/batch.mjs';
import { fixtureRightsAudit } from '../packages/social-engine/src/rights.mjs';
import {
  assessWebsiteText,
  inventoryWebsiteContent,
  pickWebsiteBriefs,
  syncContentLibrary,
} from '../packages/social-engine/src/content-library.mjs';
import { emptyState, publishDue } from '../packages/social-engine/src/engine.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';
import { writePng } from '../packages/social-engine/src/image.mjs';

function photos(dir, count) {
  for (let i = 1; i <= count; i += 1) {
    const rgba = Buffer.alloc(1400 * 1100 * 4, 40 + i * 9);
    for (let p = 3; p < rgba.length; p += 4) rgba[p] = 255;
    writePng(join(dir, `foto-${i}.png`), 1400, 1100, rgba);
  }
}

test('website inventory stays empty when repository files are missing', () => {
  assert.deepEqual(inventoryWebsiteContent('/var/task'), []);
});

test('website inventory covers Dutch, English and German repository content', () => {
  const library = inventoryWebsiteContent();
  assert.ok(library.length > 30);
  for (const lang of ['nl', 'en', 'de']) {
    assert.ok(library.some((item) => item.language === lang && item.socialEligible));
  }
  const faq = library.find((item) => item.sourceId === 'website:page:faq:nl');
  assert.equal(faq.url, 'https://www.vierdaagselogeren.nl/faq');
  assert.equal(faq.file, 'src/data/pages/faq.json');
  assert.ok(faq.contentHash);
  assert.equal(faq.verificationStatus, 'website_source_unverified_freshness');
  const english = library.find((item) => item.sourceId === 'website:authority:home:en');
  assert.match(english.url, /\/en\/$/);
  assert.match(english.text, /Four Days Marches|stay/i);
});

test('website facts drop prices and availability and keep source warnings', () => {
  const assessed = assessWebsiteText('Kamperen is populair. Een plek kost €40 en is vaak volgeboekt. Begin op tijd met zoeken.');
  assert.doesNotMatch(assessed.text, /€40|volgeboekt/);
  assert.ok(assessed.warnings.length >= 1);
  const briefs = pickWebsiteBriefs(inventoryWebsiteContent(), { language: 'nl', count: 10 });
  assert.equal(briefs.length, 10);
  assert.equal(new Set(briefs.map((brief) => `${brief.source.sourceId}:${brief.angle.id}`)).size, 10);
});

test('website and combined batches keep sources, photos and simulated publish', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-web-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  photos(dir, 12);
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Websitebatch',
    periodStart: '2027-09-01',
    periodEnd: '2027-09-20',
    requestedCount: 10,
    sourceMode: 'website',
    language: 'nl',
  });
  for (let i = 1; i <= 12; i += 1) {
    importImage(state, batch.id, {
      filename: `foto-${i}.png`,
      mime: 'image/png',
      buffer: readFileSync(join(dir, `foto-${i}.png`)),
      tags: ['wandelen', 'vierdaagse', 'wandelaars', 'nijmegen', 'stad', 'skyline', 'omgeving', 'brug', 'bereikbaarheid', 'camping', 'hotel', 'kamer', 'interieur', 'overnachten', 'accommodatie', 'gastvrijheid'],
      rightsConfirmed: true,
    });
  }
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const processed = processBatch(state, batch.id);
  assert.equal(processed.posts.length, 10);
  assert.equal(new Set(processed.posts.map((post) => post.caption)).size, 10);
  for (const post of processed.posts) {
    assert.ok(post.websiteUrl.startsWith('https://www.vierdaagselogeren.nl'));
    assert.ok(post.websiteHash);
    if (post.format === 'photo') assert.ok(post.sourcePhotoId);
    else assert.equal(post.sourcePhotoId, null);
    assert.doesNotMatch(post.caption, /€\s?\d+/);
    assert.ok(post.sources.some((source) => source.type === 'website' && source.url));
  }

  const warned = processed.posts.filter((post) => post.warnings.length);
  const bulk = approveBatchPosts(state, batch.id, processed.posts.map((post) => post.id), 'owner');
  assert.ok(warned.length >= 1);
  assert.ok(warned.every((post) => !bulk.approved.includes(post.id)));
  const first = warned[0];
  if (first.format === 'carousel') first.slides.forEach((_, index) => reviewCarouselSlide(state, first.id, index, 'owner'));
  approveBatchPost(state, first.id, 'owner', true);
  assert.equal(state.posts.find((post) => post.id === first.id).status, 'approved');

  const previous = state.contentLibrary.map((item) => (
    item.sourceId === first.websiteSourceId ? { ...item, contentHash: 'old-hash' } : item
  ));
  state.contentLibrary = previous;
  const sync = syncContentLibrary(state, inventoryWebsiteContent());
  assert.ok(sync.changed.includes(first.websiteSourceId));
  assert.equal(state.posts.find((post) => post.id === first.id).status, 'pending_review');
  assert.equal(state.posts.find((post) => post.id === first.id).staleSource, true);

  const second = processed.posts.find((post) => post.id !== first.id);
  if (state.posts.find((post) => post.id === second.id).status === 'pending_review') {
    if (second.format === 'carousel') second.slides.forEach((_, index) => reviewCarouselSlide(state, second.id, index, 'owner'));
    approveBatchPost(state, second.id, 'owner', true);
  }
  scheduleBatch(state, batch.id, 'owner');
  const scheduled = state.posts.find((post) => post.id === second.id);
  scheduled.scheduledAt = new Date(Date.now() - 1000).toISOString();
  const published = await publishDue(state, new Date(), 'owner');
  assert.ok(published.length >= 1);
  assert.ok(published.every((entry) => entry.live === false && entry.calls.every((call) => call.live === false)));
});

test('combined mode stores both website and owner text', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-combined-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  photos(dir, 4);
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Combi',
    periodStart: '2027-09-01',
    periodEnd: '2027-09-10',
    requestedCount: 2,
    sourceMode: 'combined',
    language: 'en',
  });
  for (let i = 1; i <= 4; i += 1) {
    importImage(state, batch.id, {
      filename: `foto-${i}.png`,
      mime: 'image/png',
      buffer: readFileSync(join(dir, `foto-${i}.png`)),
      rightsConfirmed: true,
      tags: ['wandelen', 'vierdaagse', 'wandelaars', 'nijmegen', 'stad', 'skyline', 'omgeving', 'brug', 'bereikbaarheid', 'camping', 'hotel', 'kamer', 'interieur', 'overnachten', 'accommodatie', 'gastvrijheid'],
    });
  }
  importTexts(state, batch.id, [{ body: 'Owner note about a quiet night.', audience: 'walker' }]);
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const processed = processBatch(state, batch.id);
  assert.ok(processed.posts.length >= 1);
  assert.ok(processed.posts[0].sources.some((source) => source.type === 'website'));
  assert.ok(processed.posts[0].sources.some((source) => source.type === 'owner_text'));
  assert.match(processed.posts[0].ownerText, /Owner note/);
});
