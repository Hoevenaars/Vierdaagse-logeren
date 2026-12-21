import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createBatch, importImage, processBatch } from '../packages/social-engine/src/batch.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { inferPhotoTags } from '../packages/social-engine/src/photo-tags.mjs';
import { assessPhotoRights } from '../packages/social-engine/src/rights.mjs';
import { writeState } from '../packages/social-engine/src/store.mjs';
import { writePng } from '../packages/social-engine/src/image.mjs';

test('owner filenames get matching tags and a fallback set', () => {
  assert.ok(inferPhotoTags('boerencamping-weide.webp').includes('camping'));
  assert.ok(inferPhotoTags('IMG_1234.jpg').includes('kamer'));
});

test('owner-confirmed uploads are usable and a website batch can run on the image bank', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-ready-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  const width = 1400;
  const height = 1100;
  const rgba = Buffer.alloc(width * height * 4, 80);
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
  const photoPath = join(dir, 'camping-tent.png');
  writePng(photoPath, width, height, rgba);

  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Snel',
    periodStart: '2027-07-13',
    periodEnd: '2027-07-20',
    requestedCount: 5,
    sourceMode: 'website',
    language: 'nl',
  });
  const imported = importImage(state, batch.id, {
    filename: 'camping-tent.png',
    mime: 'image/png',
    buffer: readFileSync(photoPath),
    rightsConfirmed: true,
  });
  assert.equal(imported.media.rightsStatus, 'verified');
  assert.equal(assessPhotoRights(imported.media).ok, true);
  assert.ok(imported.media.tags.includes('camping'));

  const processed = processBatch(state, batch.id);
  assert.ok(processed.posts.length >= 1);
  assert.ok(state.media.some((row) => String(row.id).startsWith('bank:')));
  assert.ok(processed.posts.some((post) => post.status === 'pending_review'));
  assert.ok(processed.posts.filter((post) => post.format === 'photo' && post.sourcePhotoId).length >= 1);
});

test('website batch works without owner uploads', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-bank-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  process.env.SOCIAL_MEDIA_ROOT = join(dir, 'media');
  writeState(emptyState());
  const state = emptyState();
  const batch = createBatch(state, {
    title: 'Bank',
    periodStart: '2027-07-13',
    periodEnd: '2027-07-20',
    requestedCount: 5,
    sourceMode: 'website',
    language: 'nl',
  });
  const processed = processBatch(state, batch.id);
  assert.notEqual(processed.batch?.status || processed.status, 'needs_input');
  assert.ok((processed.posts || []).some((post) => post.status === 'pending_review'));
});
