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
} from '../packages/social-engine/src/batch.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';
import { renderImage } from '../packages/social-engine/src/image.mjs';
import { writePng } from '../packages/social-engine/src/image.mjs';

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
    requestedCount: 1,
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
  });
  importTexts(state, batch.id, [{ body: 'Wandelaars zoeken een slaapplek rond Nijmegen.', audience: 'walker' }]);
  const post = processBatch(state, batch.id).posts[0];
  assert.equal(post.status, 'failed');
  assert.equal(post.visualGate.ok, false);
  assert.throws(() => approveBatchPost(state, post.id, 'owner', true), /review|kwaliteit|klein|uitsnede/i);
});
