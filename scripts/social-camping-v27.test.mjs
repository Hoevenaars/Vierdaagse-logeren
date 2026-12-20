import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCampingBatch, CAMPING_POSTS_V27 } from '../packages/social-engine/src/camping-v27.mjs';
import { loadImageBank } from '../packages/social-engine/src/image-bank.mjs';

test('v2.7 camping batch keeps audience split, unique copy and verified images', () => {
  const posts = buildCampingBatch(loadImageBank());
  assert.equal(posts.length, 20);
  assert.equal(posts.filter((post) => post.audience === 'seeker').length, 8);
  assert.equal(posts.filter((post) => post.audience === 'provider').length, 8);
  assert.equal(posts.filter((post) => post.audience === 'tip').length, 4);
  assert.equal(new Set(posts.map((post) => post.headline)).size, 20);
  assert.equal(new Set(posts.map((post) => post.caption)).size, 20);
  const used = posts.filter((post) => post.image).map((post) => post.image.id);
  assert.equal(new Set(used).size, used.length);
  assert.ok(posts.every((post) => post.quality.ok));
  assert.ok(posts.every((post) => post.publication === 'blocked'));
  assert.ok(posts.filter((post) => post.image).every((post) => post.rightsStatus === 'verified' && post.illustrative));
  assert.ok(CAMPING_POSTS_V27.every((post) => post.caption.length > 80));
});
