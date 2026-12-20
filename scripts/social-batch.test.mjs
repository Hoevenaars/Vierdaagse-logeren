import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import {
  approveBatchPosts,
  createBatch,
  importImage,
  importTexts,
  processBatch,
  regenerateBatchPost,
  scheduleBatch,
  updateBatchPost,
} from '../packages/social-engine/src/batch.mjs';
import { emptyState, publishDue } from '../packages/social-engine/src/engine.mjs';
import { handleMcp } from '../packages/social-engine/src/mcp.mjs';
import { readState, writeState } from '../packages/social-engine/src/store.mjs';
import { optimizeCopy } from '../packages/social-engine/src/copy.mjs';

function fixtureDir() {
  const dir = mkdtempSync(join(tmpdir(), 'vl-batch-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  const py = `
from PIL import Image, ImageDraw
from pathlib import Path
root = Path(${JSON.stringify(dir)})
for i in range(25):
    im = Image.new('RGB', (1400, 1000), (20 + i * 7, 90, 70))
    d = ImageDraw.Draw(im)
    d.rectangle((40, 40, 400, 200), fill=(245, 239, 225))
    d.text((60, 90), f'sfeer {i+1}', fill=(4, 52, 44))
    im.save(root / f'foto-{i+1:02d}.jpg', quality=85)
`;
  const made = spawnSync('python3', ['-c', py], { encoding: 'utf8' });
  assert.equal(made.status, 0, made.stderr);
  return dir;
}

test('batch import, matching, review, approval and simulated publish', () => {
  const dir = fixtureDir();
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Acceptatiebatch',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-25',
    requestedCount: 20,
    walkerShare: 3,
    providerShare: 2,
  });
  for (let i = 1; i <= 25; i += 1) {
    const filename = `foto-${String(i).padStart(2, '0')}.jpg`;
    importImage(state, batch.id, {
      filename,
      mime: 'image/jpeg',
      buffer: readFileSync(join(dir, filename)),
      tags: [i % 2 ? 'wandelen' : 'camping'],
      audience: i % 2 ? 'walker' : 'provider',
    });
  }
  const duplicate = importImage(state, batch.id, {
    filename: 'foto-01-kopie.jpg',
    mime: 'image/jpeg',
    buffer: readFileSync(join(dir, 'foto-01.jpg')),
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
  const processed = processBatch(state, batch.id);
  assert.equal(processed.posts.length, 20);
  assert.ok(processed.posts.length <= 20);
  assert.equal(new Set(processed.posts.map((post) => post.sourcePhotoId)).size, processed.posts.length);
  for (const post of processed.posts) {
    if (post.audience === 'walker') assert.match(post.caption, /Wandelaars|Vergelijk campings/);
    if (post.audience === 'provider') assert.match(post.caption, /Aanbieders|Bied je slaapplek/);
  }
  for (const post of processed.posts) {
    assert.equal(post.status, 'pending_review');
    assert.ok(post.renderPath);
    assert.doesNotMatch(post.caption, /€\s?\d+/);
    assert.equal(post.template.version, 'v1.2.0');
    const rendered = readFileSync(post.renderPath);
    assert.ok(rendered.length > 1000);
  }

  assert.throws(() => approveBatchPosts(state, batch.id, processed.posts.map((post) => post.id), 'cursor'), /eigenaar/);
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
    history: [],
    scheduledAt: null,
  });
  second.postIds.push('extra-approved');
  scheduleBatch(state, second.id, 'owner');
  assert.notEqual(second.status, 'scheduled');
  assert.match(second.missing.join(' '), /tijdslots/);

  const edited = updateBatchPost(state, scheduled[0].id, { caption: scheduled[0].caption + ' Aangepast.' }, 'owner');
  assert.equal(edited.status, 'pending_review');
  const regenerated = regenerateBatchPost(state, scheduled[1].id, 'owner');
  assert.equal(regenerated.status, 'pending_review');
  assert.ok(regenerated.contentVersion >= 2);

  for (const post of scheduled) post.scheduledAt = new Date(Date.now() - 1000).toISOString();
  approveBatchPosts(state, batch.id, [edited.id, regenerated.id], 'owner');
  scheduleBatch(state, batch.id, 'owner');
  for (const post of state.posts) if (post.status === 'scheduled') post.scheduledAt = new Date(Date.now() - 1000).toISOString();
  const published = publishDue(state, new Date(), 'owner');
  assert.ok(published.length >= 1);
  assert.ok(published.every((entry) => entry.live === false));
  assert.equal(state.batches.find((row) => row.id === batch.id).status, 'simulated');
  const again = publishDue(state, new Date(), 'owner');
  assert.equal(again.length, 0);
});

test('copy optimizer does not invent prices and MCP cannot approve a batch', () => {
  const clean = optimizeCopy('Wandelaars zoeken een slaapplek rond Nijmegen.', 'walker', 'instagram');
  assert.doesNotMatch(clean.caption, /€/);
  const dirty = optimizeCopy('Camping is beschikbaar voor €40 per nacht.', 'walker', 'facebook');
  assert.match(dirty.caption, /€40/);
  const invented = optimizeCopy('Een rustige avond.', 'walker', 'facebook');
  assert.doesNotMatch(invented.caption, /€|beschikbaar/i);

  const dir = mkdtempSync(join(tmpdir(), 'vl-mcp-batch-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  writeState(emptyState());
  const denied = handleMcp({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'approve_batch', arguments: {} } });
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
