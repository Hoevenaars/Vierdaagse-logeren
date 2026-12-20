import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import {
  approveBatchPost,
  createBatch,
  importImage,
  importTexts,
  processBatch,
  recordRightsAudit,
} from '../packages/social-engine/src/batch.mjs';
import { fixtureRightsAudit } from '../packages/social-engine/src/rights.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';
import { renderImage } from '../packages/social-engine/src/image.mjs';
import { writePng } from '../packages/social-engine/src/image.mjs';
import { variantForContent, visualCta, visualHeadline } from '../packages/social-engine/src/visual-copy.mjs';
import { updateBatchPost } from '../packages/social-engine/src/batch.mjs';

const logo = new URL('../public/brand/logo-horizontal.png', import.meta.url).pathname;

test('visual engine renders the three formats with official typography', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-visual-'));
  const photo = join(dir, 'foto.jpg');
  await sharp('public/images/zevenheuvelenweg.webp').resize(1600, 1200, { fit: 'cover' }).jpeg().toFile(photo);
  for (const [width, height] of [[1080, 1350], [1080, 1080], [1200, 630]]) {
    const out = join(dir, `${width}x${height}.png`);
    const gate = renderImage({
      photo,
      logo,
      out,
      width,
      height,
      headline: 'Größe und café bij Nijmegen',
      support: 'Korte toelichting',
      cta: 'Vergelijk campings',
      audience: 'walker',
      rightsConfirmed: true,
      focusX: 0.55,
      focusY: 0.42,
    });
    const meta = await sharp(out).metadata();
    assert.equal(gate.ok, true);
    assert.equal(meta.width, width);
    assert.equal(meta.height, height);
    assert.equal(gate.engine, 'v2.2.0');
    assert.ok(gate.headlineContrast >= 4.5);
  }
});

test('failed visual gate blocks approval and scheduling', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-visual-fail-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Te klein',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-20',
    requestedCount: 6,
    sourceMode: 'owner',
  });
  const rgba = Buffer.alloc(640 * 480 * 4, 80);
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  const photo = join(dir, 'klein.png');
  writePng(photo, 640, 480, rgba);
  importImage(state, batch.id, {
    filename: 'klein.png',
    mime: 'image/png',
    buffer: readFileSync(photo),
    rightsConfirmed: true,
    tags: ['wandelen', 'vierdaagse', 'nijmegen', 'hotel', 'kamer', 'overnachten', 'camping', 'tent'],
  });
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const post = processBatch(state, batch.id).posts.find((row) => row.format === 'photo');
  assert.equal(post.status, 'failed');
  assert.equal(post.visualGate.ok, false);
  assert.throws(() => approveBatchPost(state, post.id, 'owner', true), /review|kwaliteit|klein|uitsnede/i);
});

test('content type selects cinematic or editorial and languages keep short CTAs', () => {
  assert.equal(variantForContent('walker', 'stay-types'), 'cinematic');
  assert.equal(variantForContent('walker', 'checklist'), 'editorial');
  assert.equal(variantForContent('provider', 'providers', 'hotel'), 'cinematic');
  assert.equal(variantForContent('provider', 'providers', 'over-ons'), 'editorial');
  assert.equal(visualCta({ audience: 'walker', angle: 'stay-types', language: 'en' }), 'Find your stay');
  assert.equal(visualCta({ audience: 'provider', angle: 'providers', language: 'de' }), 'Unterkunft anmelden');
  assert.match(visualHeadline({ audience: 'walker', angle: 'checklist', language: 'nl' }), /overnachten/);
});

test('manual focus and template changes rerender without offering a failed post', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-visual-focus-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Focus',
    periodStart: '2027-07-12',
    periodEnd: '2027-07-20',
    requestedCount: 6,
    sourceMode: 'owner',
  });
  const photo = join(dir, 'foto.jpg');
  await sharp('public/images/zevenheuvelenweg.webp').resize(1600, 1200, { fit: 'cover' }).jpeg().toFile(photo);
  importImage(state, batch.id, {
    filename: 'foto.jpg',
    mime: 'image/jpeg',
    buffer: readFileSync(photo),
    rightsConfirmed: true,
    focusX: 0.4,
    focusY: 0.45,
    tags: ['wandelen', 'vierdaagse', 'nijmegen', 'hotel', 'kamer', 'overnachten', 'accommodatie', 'camping', 'brug', 'stad'],
  });
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  for (const photo of state.media) recordRightsAudit(state, photo.id, fixtureRightsAudit(photo.hash), 'owner');
  const post = processBatch(state, batch.id).posts.find((row) => row.format === 'photo');
  assert.equal(post.status, 'pending_review');
  assert.equal(post.variant, 'cinematic');
  const before = post.renderHash;
  const edited = updateBatchPost(state, post.id, { focusX: 0.7, focusY: 0.3, variant: 'editorial' }, 'owner');
  assert.equal(edited.variant, 'editorial');
  assert.equal(edited.status, 'pending_review');
  assert.notEqual(edited.renderHash, before);
  assert.equal(edited.visualGate.ok, true);
});
