import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  approveBatchPost,
  approveBatchPosts,
  createBatch,
  importImage,
  importTexts,
  processBatch,
  refreshFromSource,
  recordRightsAudit,
  scheduleBatch,
  updateBatchPost,
} from '../packages/social-engine/src/batch.mjs';
import { fixtureRightsAudit } from '../packages/social-engine/src/rights.mjs';
import { emptyState, publishDue } from '../packages/social-engine/src/engine.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';
import { writePng, renderImage, probeImage } from '../packages/social-engine/src/image.mjs';
import { studioActor } from '../src/lib/social-studio-auth.mjs';
import { findUnconfirmedClaims } from '../packages/social-engine/src/copy.mjs';
import { planSlots } from '../packages/social-engine/src/planner.mjs';

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'vl-v122-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  return dir;
}

function png(dir, name, tone) {
  const width = 1400;
  const height = 1100;
  const rgba = Buffer.alloc(width * height * 4, tone);
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  const path = join(dir, name);
  writePng(path, width, height, rgba);
  return path;
}

test('default source mode is combined and planner uses five weekdays', () => {
  const batch = createBatch(emptyState(), {
    title: 'Standaard',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-18',
    requestedCount: 5,
  });
  assert.equal(batch.sourceMode, 'combined');
  const slots = planSlots('2027-07-12', '2027-07-18', 5);
  assert.equal(slots.length, 5);
  assert.equal(new Set(slots).size, 5);
});

test('upload limits, rights confirmation and approval bypass are enforced', () => {
  const dir = setup();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Rechten',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-30',
    requestedCount: 6,
    sourceMode: 'owner',
  });
  const path = png(dir, 'a.png', 80);
  assert.throws(() => importImage(state, batch.id, {
    filename: 'groot.png',
    mime: 'image/png',
    buffer: Buffer.alloc(8 * 1024 * 1024 + 1),
    rightsConfirmed: true,
  }), /8 MB/);
  const imported = importImage(state, batch.id, {
    filename: 'a.png',
    mime: 'image/png',
    buffer: readFileSync(path),
    tags: ['wandelen', 'vierdaagse', 'nijmegen', 'hotel', 'kamer', 'overnachten', 'accommodatie', 'camping', 'brug', 'stad'],
  });
  assert.equal(imported.media.rightsConfirmed, false);
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  const processed = processBatch(state, batch.id);
  assert.ok(processed.posts.some((post) => post.format === 'photo' && post.status === 'needs_media') || processed.posts.every((post) => post.format !== 'photo'));

  const ok = importImage(state, batch.id, {
    filename: 'b.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'b.png', 120)),
    rightsConfirmed: true,
    tags: ['wandelen', 'vierdaagse', 'nijmegen', 'hotel', 'kamer', 'overnachten', 'accommodatie', 'camping', 'brug', 'stad'],
  });
  assert.equal(ok.media.rightsStatus, 'cleared');
  assert.equal(ok.media.rightsAudit.flag, 'rights_unverified');
  const blocked = processBatch(state, batch.id);
  const blockedPhoto = blocked.posts.find((row) => row.format === 'photo');
  assert.equal(blockedPhoto.status, 'needs_media');
  recordRightsAudit(state, ok.media.id, fixtureRightsAudit(ok.media.hash), 'owner');
  const again = processBatch(state, batch.id);
  const post = again.posts.find((row) => row.status === 'pending_review' && row.format === 'photo');
  assert.throws(() => approveBatchPost(state, post.id, 'cursor', true), /eigenaar/);
  approveBatchPost(state, post.id, 'owner', true);
  const logCount = state.approvalLog.length;
  assert.throws(() => approveBatchPost(state, post.id, 'owner', true), /review/);
  assert.equal(state.approvalLog.length, logCount);
  const bulk = approveBatchPosts(state, batch.id, [post.id], 'owner');
  assert.equal(bulk.approved.length, 0);
  assert.equal(state.approvalLog.length, logCount);
});

test('content edits invalidate approval and rerender headline changes', () => {
  const dir = setup();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Wijziging',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-30',
    requestedCount: 6,
    sourceMode: 'owner',
  });
  importImage(state, batch.id, {
    filename: 'a.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'a.png', 60)),
    rightsConfirmed: true,
    tags: ['wandelen', 'vierdaagse', 'nijmegen', 'hotel', 'kamer', 'overnachten', 'accommodatie', 'camping', 'brug', 'stad'],
  });
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const post = processBatch(state, batch.id).posts.find((row) => row.format === 'photo' && row.status === 'pending_review');
  approveBatchPost(state, post.id, 'owner', true);
  scheduleBatch(state, batch.id, 'owner');
  const before = post.renderHash;
  const edited = updateBatchPost(state, post.id, { headline: 'Nieuwe kop voor wandelaars', cta: 'Bekijk campings.' }, 'owner');
  assert.equal(edited.status, 'pending_review');
  assert.equal(edited.scheduledAt, null);
  assert.equal(edited.approvedContentVersion, null);
  assert.notEqual(edited.renderHash, before);
});

test('a room photo is not used for a route or start-time topic', () => {
  const dir = setup();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Fotomatch',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-30',
    requestedCount: 1,
    sourceMode: 'website',
    language: 'nl',
  });
  importImage(state, batch.id, {
    filename: 'kamer.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'kamer.png', 90)),
    rightsConfirmed: true,
    tags: ['kamer', 'interieur', 'hotel'],
  });
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const processed = processBatch(state, batch.id);
  assert.ok(processed.posts.every((post) => post.status === 'needs_media' || !['search-nights', 'access-start', 'city-region'].includes(post.topicId) || post.photoFilename !== 'kamer.png'));
  assert.ok(processed.posts.some((post) => post.status === 'needs_media') || processed.posts.every((post) => post.topicId !== 'access-start'));
});

test('fact checks cover English and German commercial claims', () => {
  assert.ok(findUnconfirmedClaims('This is the cheapest guaranteed stay.', 'A quiet room.').length);
  assert.ok(findUnconfirmedClaims('Das ist der günstigste Preis und ausgebucht.', 'Ein ruhiges Zimmer.').length);
});

test('JPEG and WebP photos render through the single pipeline', async () => {
  const dir = setup();
  const jpg = join(dir, 'bron.jpg');
  const webp = join(dir, 'bron.webp');
  const sharp = (await import('sharp')).default;
  await sharp({ create: { width: 1400, height: 1100, channels: 3, background: '#1d5a46' } }).jpeg().toFile(jpg);
  await sharp({ create: { width: 1400, height: 1100, channels: 3, background: '#245c48' } }).webp().toFile(webp);
  assert.equal(probeImage(jpg).width > 0, true);
  assert.equal(probeImage(webp).width > 0, true);
  const logo = new URL('../public/brand/logo-horizontal.png', import.meta.url).pathname;
  for (const photo of [jpg, webp]) {
    const out = join(dir, `${photo.endsWith('jpg') ? 'jpg' : 'webp'}-out.png`);
    const gate = renderImage({
      photo,
      logo,
      out,
      width: 1080,
      height: 1350,
      headline: 'Overnachten bij Nijmegen',
      cta: 'Vergelijk campings',
      audience: 'walker',
      rightsConfirmed: true,
    });
    assert.equal(gate.ok, true);
    assert.ok(readFileSync(out).length > 1000);
  }
});

test('refreshFromSource updates hash and requires reapproval; stale publish is blocked', async () => {
  const dir = setup();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Bron',
    periodStart: '2027-09-01',
    periodEnd: '2027-09-30',
    requestedCount: 6,
    sourceMode: 'website',
    language: 'nl',
  });
  importImage(state, batch.id, {
    filename: 'a.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'a.png', 40)),
    rightsConfirmed: true,
    tags: ['wandelen', 'vierdaagse', 'nijmegen', 'hotel', 'kamer', 'overnachten', 'accommodatie', 'camping', 'brug', 'stad'],
  });
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const post = processBatch(state, batch.id).posts.find((row) => row.format === 'photo' && row.status === 'pending_review');
  approveBatchPost(state, post.id, 'owner', true);
  const oldHash = post.websiteHash;
  state.contentLibrary = state.contentLibrary.map((item) => (
    item.sourceId === post.websiteSourceId ? { ...item, contentHash: 'stale' } : item
  ));
  post.websiteHash = 'stale';
  const refreshed = refreshFromSource(state, post.id, 'owner');
  assert.notEqual(refreshed.websiteHash, 'stale');
  assert.equal(refreshed.status, 'pending_review');
  assert.equal(refreshed.staleSource, false);
  assert.ok(oldHash);
  approveBatchPost(state, post.id, 'owner', true);
  scheduleBatch(state, batch.id, 'owner');
  post.approvedContentVersion = 0;
  post.scheduledAt = new Date(Date.now() - 1000).toISOString();
  post.status = 'scheduled';
  const published = await publishDue(state, new Date(), 'owner');
  assert.equal(published.length, 0);
  assert.equal(state.posts.find((row) => row.id === post.id).status, 'failed');
});

test('studio actor is derived from authorization, not from a client field', () => {
  assert.equal(studioActor({ headers: { host: 'example.com' } }), null);
  process.env.SOCIAL_STUDIO_LOCAL = '1';
  assert.equal(studioActor({ headers: { host: '127.0.0.1:4177' } }), 'owner');
});
