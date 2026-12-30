import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  INDEXNOW_HOST,
  INDEXNOW_KEY,
  INDEXNOW_KEY_FILE,
  INDEXNOW_KEY_LOCATION,
  INDEXNOW_ORIGIN,
  canonicalSitemapUrls,
  diffIndexNowUrls,
  extractLocs,
  indexNowPayload,
  isCanonicalIndexNowUrl,
  isProductionIndexNowDeploy,
} from '../src/lib/indexnow.mjs';

test('IndexNow key file is public, 32 hex chars, and contains exactly the key', () => {
  assert.match(INDEXNOW_KEY, /^[a-f0-9]{32}$/);
  const path = join('public', INDEXNOW_KEY_FILE);
  assert.equal(existsSync(path), true);
  assert.equal(readFileSync(path, 'utf8'), INDEXNOW_KEY);
  assert.equal(INDEXNOW_KEY_LOCATION, INDEXNOW_ORIGIN + '/' + INDEXNOW_KEY_FILE);
});

test('only successful Production deploys may notify IndexNow', () => {
  assert.equal(isProductionIndexNowDeploy('Production', 'success'), true);
  assert.equal(isProductionIndexNowDeploy('Preview', 'success'), false);
  assert.equal(isProductionIndexNowDeploy('Production', 'failure'), false);
  assert.equal(isProductionIndexNowDeploy('production', 'success'), false);
});

test('only canonical https URLs on the sitemap host are eligible', () => {
  assert.equal(isCanonicalIndexNowUrl('https://www.vierdaagselogeren.nl/campings/'), true);
  assert.equal(isCanonicalIndexNowUrl('https://vierdaagselogeren.nl/campings/'), false);
  assert.equal(isCanonicalIndexNowUrl('https://vierdaagse-logeren.vercel.app/campings/'), false);
  assert.equal(isCanonicalIndexNowUrl('http://www.vierdaagselogeren.nl/campings/'), false);
  assert.deepEqual(
    canonicalSitemapUrls([
      'https://www.vierdaagselogeren.nl/',
      'https://www.vierdaagselogeren.nl/',
      'https://vierdaagselogeren.nl/',
      'https://www.vierdaagselogeren.nl/faq/',
    ]),
    ['https://www.vierdaagselogeren.nl/', 'https://www.vierdaagselogeren.nl/faq/'],
  );
});

test('sitemap loc extraction and first-run diff submit every current URL', () => {
  const xml = '<urlset><url><loc>https://www.vierdaagselogeren.nl/</loc></url><url><loc> https://www.vierdaagselogeren.nl/faq/ </loc></url></urlset>';
  assert.deepEqual(extractLocs(xml), [
    'https://www.vierdaagselogeren.nl/',
    'https://www.vierdaagselogeren.nl/faq/',
  ]);
  const current = {
    'https://www.vierdaagselogeren.nl/': 'aaa',
    'https://www.vierdaagselogeren.nl/faq/': 'bbb',
  };
  assert.deepEqual(diffIndexNowUrls(current, null), [
    'https://www.vierdaagselogeren.nl/',
    'https://www.vierdaagselogeren.nl/faq/',
  ]);
});

test('later deploys submit new, changed and removed canonical URLs only', () => {
  const previous = {
    'https://www.vierdaagselogeren.nl/': 'aaa',
    'https://www.vierdaagselogeren.nl/faq/': 'bbb',
    'https://www.vierdaagselogeren.nl/oud/': 'ccc',
  };
  const current = {
    'https://www.vierdaagselogeren.nl/': 'aaa',
    'https://www.vierdaagselogeren.nl/faq/': 'changed',
    'https://www.vierdaagselogeren.nl/nieuw/': 'ddd',
  };
  assert.deepEqual(diffIndexNowUrls(current, previous), [
    'https://www.vierdaagselogeren.nl/faq/',
    'https://www.vierdaagselogeren.nl/nieuw/',
    'https://www.vierdaagselogeren.nl/oud/',
  ]);
});

test('IndexNow payload uses the canonical host, key and keyLocation', () => {
  const payload = indexNowPayload(['https://www.vierdaagselogeren.nl/']);
  assert.equal(payload.host, INDEXNOW_HOST);
  assert.equal(payload.key, INDEXNOW_KEY);
  assert.equal(payload.keyLocation, INDEXNOW_KEY_LOCATION);
  assert.deepEqual(payload.urlList, ['https://www.vierdaagselogeren.nl/']);
});
