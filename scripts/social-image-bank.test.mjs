import assert from 'node:assert/strict';
import test from 'node:test';
import { buildConceptPosts, CAMPING_CONCEPTS } from '../packages/social-engine/src/camping-concepts.mjs';
import { loadImageBank, selectBankImage } from '../packages/social-engine/src/image-bank.mjs';
import { assessPhotoRights } from '../packages/social-engine/src/rights.mjs';

test('owner packs import as unique AI illustrations and stay unpublished', () => {
  const images = loadImageBank();
  assert.equal(images.length, 22);
  assert.equal(new Set(images.map((image) => image.hash)).size, 22);
  assert.equal(new Set(images.map((image) => image.id)).size, 22);
  for (const image of images) {
    assert.equal(image.aiGenerated, true);
    assert.equal(image.illustrativeOnly, true);
    assert.equal(image.publicationApproved, false);
    assert.equal(assessPhotoRights({ hash: image.hash, rightsAudit: image.rightsAudit }).ok, true);
    assert.ok(image.bytes < 8 * 1024 * 1024);
    assert.equal(image.orientation, 'landscape');
  }
  const freshCamping = images.filter((image) => image.id.startsWith('ai-camping-'));
  assert.equal(freshCamping.length, 16);
  assert.equal(freshCamping.filter((image) => image.usable).length, 14);
  assert.equal(images.find((image) => image.id === 'ai-camping-13').usable, false);
  assert.equal(images.find((image) => image.id === 'ai-camping-16').usable, false);
});

test('concept posts stay distinct, prefer camping, and do not reuse an image', () => {
  const images = loadImageBank();
  const posts = buildConceptPosts(images, selectBankImage);
  assert.equal(posts.length, 20);
  assert.ok(posts.filter((post) => post.camping).length >= 12);
  assert.equal(new Set(posts.map((post) => post.headline)).size, 20);
  assert.equal(new Set(posts.map((post) => post.caption)).size, 20);
  const used = posts.map((post) => post.imageId).filter(Boolean);
  assert.equal(new Set(used).size, used.length);
  assert.equal(posts.filter((post) => post.camping && post.imageId).length, 14);
  assert.ok(posts.every((post) => post.publication === 'blocked'));
  assert.ok(posts.some((post) => post.audience === 'walker'));
  assert.ok(posts.some((post) => post.audience === 'provider'));
  assert.ok(posts.every((post) => !/gegarandeerd|boekingen gegarandeerd/i.test(post.caption)));
  assert.ok(CAMPING_CONCEPTS.every((concept) => concept.url.startsWith('https://www.vierdaagselogeren.nl/')));
});
