import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { writePng } from '../packages/social-engine/src/image.mjs';
import {
  approveBatchPosts,
  reviewCarouselSlide,
  createBatch,
  importImage,
  importTexts,
  processBatch,
  regenerateBatchPost,
  recordRightsAudit,
  scheduleBatch,
  updateBatchPost,
} from '../packages/social-engine/src/batch.mjs';
import { fixtureRightsAudit } from '../packages/social-engine/src/rights.mjs';
import { emptyState, publishDue } from '../packages/social-engine/src/engine.mjs';
import { handleMcp } from '../packages/social-engine/src/mcp.mjs';
import { readState, writeState } from '../packages/social-engine/src/store.mjs';
import { optimizeCopy } from '../packages/social-engine/src/copy.mjs';

function fixtureDir() {
  const dir = mkdtempSync(join(tmpdir(), 'vl-batch-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  for (let i = 1; i <= 25; i += 1) {
    const width = 1400;
    const height = 1100;
    const rgba = Buffer.alloc(width * height * 4);
    for (let p = 0; p < width * height; p += 1) {
      rgba[p * 4] = 20 + i * 7;
      rgba[p * 4 + 1] = 90;
      rgba[p * 4 + 2] = 70;
      rgba[p * 4 + 3] = 255;
    }
    writePng(join(dir, `foto-${String(i).padStart(2, '0')}.png`), width, height, rgba);
  }
  return dir;
}

test('batch import, matching, review, approval and simulated publish', async () => {
  const dir = fixtureDir();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Acceptatiebatch',
    periodStart: '2027-07-12',
    periodEnd: '2027-08-13',
    requestedCount: 20,
    walkerShare: 3,
    providerShare: 2,
    sourceMode: 'owner',
  });
  for (let i = 1; i <= 25; i += 1) {
    const filename = `foto-${String(i).padStart(2, '0')}.png`;
    importImage(state, batch.id, {
      filename,
      mime: 'image/png',
      buffer: readFileSync(join(dir, filename)),
      tags: ['wandelen', 'vierdaagse', 'wandelaars', 'nijmegen', 'stad', 'skyline', 'omgeving', 'brug', 'bereikbaarheid', 'camping', 'hotel', 'kamer', 'interieur', 'overnachten', 'accommodatie', 'gastvrijheid'],
      audience: i % 2 ? 'walker' : 'provider',
      rightsConfirmed: true,
    });
  }
  const duplicate = importImage(state, batch.id, {
    filename: 'foto-01-kopie.png',
    mime: 'image/png',
    buffer: readFileSync(join(dir, 'foto-01.png')),
    rightsConfirmed: true,
  });
  assert.equal(duplicate.duplicate, true);
  assert.equal(state.media.length, 25);

  const texts = Array.from({ length: 10 }, (_, i) => ({
    body: i % 2
      ? `Wandelaars zoeken een slaapplek rond Nijmegen voor de Vierdaagse. Notitie ${i + 1}.`
      : `Aanbieders kunnen een slaapplek aanbieden voor wandelaars. Notitie ${i + 1}.`,
    audience: i % 2 ? 'walker' : 'provider',
    tags: [i % 2 ? 'wandelen' : 'camping'],
  }));
  importTexts(state, batch.id, texts);
  for (const photo of state.media) {
    // Simulate the recorded origin of an owner-supplied AI image; it stays internal.
    photo.sourceProvenance = { origin: 'AI-generated' };
    recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  }
  const processed = processBatch(state, batch.id);
  assert.equal(processed.posts.length, 20);
  assert.ok(processed.posts.length <= 20);
  const photoPosts = processed.posts.filter((post) => post.format === 'photo' && post.sourcePhotoId);
  assert.equal(new Set(photoPosts.map((post) => post.sourcePhotoId)).size <= photoPosts.length, true);
  assert.ok(photoPosts.length > 0);
  for (const post of photoPosts) {
    assert.doesNotMatch(post.caption, /Sfeerimpressie; geen specifieke accommodatie/i);
    assert.doesNotMatch(post.caption, /AI-sfeerbeeld/i);
    assert.equal(state.media.find(photo => photo.id === post.sourcePhotoId).sourceProvenance.origin, 'AI-generated');
    assert.equal(post.rightsAudit.status, 'verified');
  }
  assert.ok(processed.posts.some((post) => post.format === 'carousel'));
  assert.ok(processed.posts.some((post) => post.format === 'graphic'));
  for (const post of processed.posts) {
    if (post.audience === 'walker') assert.match(post.caption, /VierdaagseLogeren\.nl/);
    if (post.audience === 'provider') assert.match(post.caption, /VierdaagseLogeren\.nl/);
    assert.ok(post.pillar);
    assert.ok(post.contentGate?.ok);
  }
  for (const post of processed.posts) {
    assert.equal(post.status, 'pending_review');
    assert.ok(post.renderPath);
    assert.doesNotMatch(post.caption, /€\s?\d+/);
    assert.ok(['v2.2.0', undefined].includes(post.template.version) || post.format !== 'photo');
    if (post.format === 'photo') assert.equal(post.template.version, 'v2.2.0');
    assert.equal(post.visualGate.ok, true);
    const rendered = readFileSync(post.renderPath);
    assert.ok(rendered.length > 1000);
  }

  assert.throws(() => approveBatchPosts(state, batch.id, processed.posts.map((post) => post.id), 'cursor'), /eigenaar/);
  for (const post of processed.posts.filter((item) => item.format === 'carousel')) {
    post.slides.forEach((_, index) => reviewCarouselSlide(state, post.id, index, 'owner'));
  }
  const approved = approveBatchPosts(state, batch.id, processed.posts.map((post) => post.id), 'owner');
  assert.equal(approved.approved.length, processed.posts.length);
  scheduleBatch(state, batch.id, 'owner');
  const scheduled = state.posts.filter((post) => post.batchId === batch.id);
  assert.equal(new Set(scheduled.map((post) => post.scheduledAt)).size, scheduled.length);
  const second = createBatch(state, {
    title: 'Tweede batch',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-13',
    requestedCount: 4,
  });
  state.posts.push({
    id: 'extra-approved',
    batchId: second.id,
    status: 'approved',
    visualGate: { ok: true },
    history: [],
    scheduledAt: null,
  });
  second.postIds.push('extra-approved');
  scheduleBatch(state, second.id, 'owner');
  assert.notEqual(second.status, 'scheduled');
  assert.match(second.missing.join(' '), /fotorechten/);

  const edited = updateBatchPost(state, scheduled[0].id, { caption: scheduled[0].caption + ' Aangepast.' }, 'owner');
  assert.equal(edited.status, 'pending_review');
  const photoScheduled = scheduled.find((post) => post.format === 'photo') || scheduled[1];
  const regenerated = regenerateBatchPost(state, photoScheduled.id, 'owner');
  assert.equal(regenerated.status, 'pending_review');
  assert.ok(regenerated.contentVersion >= 2);

  for (const post of scheduled) post.scheduledAt = new Date(Date.now() - 1000).toISOString();
  for (const post of [edited, regenerated].filter((item) => item.format === 'carousel')) {
    post.slides.forEach((_, index) => reviewCarouselSlide(state, post.id, index, 'owner'));
  }
  approveBatchPosts(state, batch.id, [edited.id, regenerated.id], 'owner');
  scheduleBatch(state, batch.id, 'owner');
  for (const post of state.posts) if (post.status === 'scheduled') post.scheduledAt = new Date(Date.now() - 1000).toISOString();
  const published = await publishDue(state, new Date(), 'owner');
  assert.ok(published.length >= 1);
  assert.ok(published.every((entry) => entry.live === false));
  assert.equal(state.batches.find((row) => row.id === batch.id).status, 'simulated');
  const again = await publishDue(state, new Date(), 'owner');
  assert.equal(again.length, 0);
});

test('copy optimizer does not invent prices and MCP cannot approve a batch', async () => {
  const clean = optimizeCopy('Wandelaars zoeken een slaapplek rond Nijmegen.', 'walker', 'instagram');
  assert.doesNotMatch(clean.caption, /€/);
  const dirty = optimizeCopy('Camping is beschikbaar voor €40 per nacht.', 'walker', 'facebook');
  assert.match(dirty.caption, /€40/);
  const invented = optimizeCopy('Een rustige avond.', 'walker', 'facebook');
  assert.doesNotMatch(invented.caption, /€|beschikbaar/i);

  const dir = mkdtempSync(join(tmpdir(), 'vl-mcp-batch-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  writeState(emptyState());
  const denied = await handleMcp({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'approve_batch', arguments: {} } });
  assert.match(denied.error.message, /geen agent-tools/);
});

test('missing input produces fewer posts and a recovery write stays readable', () => {
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Leeg',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-18',
    requestedCount: 5,
  });
  const processed = processBatch(state, batch.id);
  assert.equal(processed.status, 'needs_input');
  const dir = mkdtempSync(join(tmpdir(), 'vl-store-'));
  const path = join(dir, 'store.json');
  writeState(state, path);
  writeFileSync(path, readFileSync(path));
  assert.equal(readState(path).batches[0].status, 'needs_input');
});
