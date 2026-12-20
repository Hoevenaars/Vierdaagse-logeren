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
  scheduleBatch,
  updateBatchPost,
} from '../packages/social-engine/src/batch.mjs';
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
  const rgba = Buffer.alloc(320 * 240 * 4, tone);
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  const path = join(dir, name);
  writePng(path, 320, 240, rgba);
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
    requestedCount: 1,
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
  });
  assert.equal(imported.media.rightsConfirmed, false);
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  const processed = processBatch(state, batch.id);
  assert.equal(processed.status || processed.batch?.status, 'needs_input');

  const ok = importImage(state, batch.id, {
    filename: 'b.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'b.png', 120)),
    rightsConfirmed: true,
  });
  assert.equal(ok.media.rightsStatus, 'cleared');
  const again = processBatch(state, batch.id);
  const post = again.posts[0];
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
    requestedCount: 1,
    sourceMode: 'owner',
  });
  importImage(state, batch.id, {
    filename: 'a.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'a.png', 60)),
    rightsConfirmed: true,
  });
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  const post = processBatch(state, batch.id).posts[0];
  approveBatchPost(state, post.id, 'owner', true);
  scheduleBatch(state, batch.id, 'owner');
  const before = post.renderHash;
  const edited = updateBatchPost(state, post.id, { headline: 'Nieuwe kop voor wandelaars', cta: 'Bekijk campings.' }, 'owner');
  assert.equal(edited.status, 'pending_review');
  assert.equal(edited.scheduledAt, null);
  assert.equal(edited.approvedContentVersion, null);
  assert.notEqual(edited.renderHash, before);
});

test('fact checks cover English and German commercial claims', () => {
  assert.ok(findUnconfirmedClaims('This is the cheapest guaranteed stay.', 'A quiet room.').length);
  assert.ok(findUnconfirmedClaims('Das ist der günstigste Preis und ausgebucht.', 'Ein ruhiges Zimmer.').length);
});

test('JPEG and WebP photos render through the single pipeline', () => {
  const dir = setup();
  const jpg = join(dir, 'bron.jpg');
  const webp = join(dir, 'bron.webp');
  writeFileSync(jpg, Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAA8AFADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDiKKKKk8sKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP//Z', 'base64'));
  writeFileSync(webp, Buffer.from('UklGRkQAAABXRUJQVlA4IDgAAADQAwCdASpQADwAPm02mEkkIqKhIagAgA2JaQAADYqnDhw4cOHDdAAA/vDo1/+6Hvq8qcyAAAAAAA==', 'base64'));
  assert.equal(probeImage(jpg).width > 0, true);
  assert.equal(probeImage(webp).width > 0, true);
  const logo = new URL('../public/brand/logo-horizontal.png', import.meta.url).pathname;
  for (const photo of [jpg, webp]) {
    const out = join(dir, `${photo.endsWith('jpg') ? 'jpg' : 'webp'}-out.png`);
    renderImage({
      photo,
      logo,
      out,
      width: 1080,
      height: 1350,
      headline: 'Overnachten bij Nijmegen voor wandelaars',
      cta: 'Vergelijk campings op VierdaagseLogeren.nl.',
    });
    assert.ok(readFileSync(out).length > 1000);
  }
});

test('refreshFromSource updates hash and requires reapproval; stale publish is blocked', () => {
  const dir = setup();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Bron',
    periodStart: '2027-09-01',
    periodEnd: '2027-09-30',
    requestedCount: 1,
    sourceMode: 'website',
    language: 'nl',
  });
  importImage(state, batch.id, {
    filename: 'a.png',
    mime: 'image/png',
    buffer: readFileSync(png(dir, 'a.png', 40)),
    rightsConfirmed: true,
  });
  const post = processBatch(state, batch.id).posts[0];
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
  const published = publishDue(state, new Date(), 'owner');
  assert.equal(published.length, 0);
  assert.equal(state.posts.find((row) => row.id === post.id).status, 'failed');
});

test('studio actor is derived from authorization, not from a client field', () => {
  assert.equal(studioActor({ headers: { host: 'example.com' } }), null);
  process.env.SOCIAL_STUDIO_LOCAL = '1';
  assert.equal(studioActor({ headers: { host: '127.0.0.1:4177' } }), 'owner');
});
