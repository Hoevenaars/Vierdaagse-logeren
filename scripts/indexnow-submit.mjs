#!/usr/bin/env node
// Notify IndexNow after a successful production deploy. Failures are logged and
// never thrown: this script always exits 0 so a search-engine outage cannot
// fail CI, and it is not part of the Vercel build.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_HOST,
  INDEXNOW_KEY,
  INDEXNOW_KEY_FILE,
  INDEXNOW_KEY_LOCATION,
  INDEXNOW_ORIGIN,
  INDEXNOW_SITEMAP_INDEX,
  canonicalSitemapUrls,
  diffIndexNowUrls,
  extractLocs,
  indexNowPayload,
  isCanonicalIndexNowUrl,
  isProductionIndexNowDeploy,
} from '../src/lib/indexnow.mjs';

const SNAPSHOT_PATH = resolve(process.env.INDEXNOW_SNAPSHOT_PATH || '.indexnow-snapshot.json');
const FETCH_TIMEOUT_MS = 15000;
const KEY_RETRIES = 6;
const KEY_RETRY_MS = 5000;
const PAGE_CONCURRENCY = 8;

function log(message) {
  console.log('[indexnow] ' + message);
}

function sleep(ms) {
  return new Promise(resolveSleep => setTimeout(resolveSleep, ms));
}

async function fetchText(url, { method = 'GET', headers, body } = {}) {
  const response = await fetch(url, {
    method,
    headers,
    body,
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  const text = await response.text();
  return { response, text };
}

function readLocalKey() {
  const publicPath = resolve('public', INDEXNOW_KEY_FILE);
  if (!existsSync(publicPath)) throw new Error('Missing public/' + INDEXNOW_KEY_FILE);
  const body = readFileSync(publicPath, 'utf8');
  if (body !== INDEXNOW_KEY) throw new Error('Key file body must be exactly the IndexNow key');
  return body;
}

function readSnapshot() {
  if (!existsSync(SNAPSHOT_PATH)) return null;
  try {
    return JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8'));
  } catch (error) {
    log('Previous snapshot unreadable, treating as first submit: ' + error.message);
    return null;
  }
}

function writeSnapshot(snapshot) {
  writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2) + '\n');
}

async function waitForLiveKey() {
  let lastError = 'key file not checked';
  for (let attempt = 1; attempt <= KEY_RETRIES; attempt++) {
    try {
      const { response, text } = await fetchText(INDEXNOW_KEY_LOCATION);
      const contentType = response.headers.get('content-type') || '';
      if (response.status === 200 && text === INDEXNOW_KEY && contentType.includes('text/plain')) {
        log('Key file is live at ' + INDEXNOW_KEY_LOCATION);
        return true;
      }
      lastError = 'status ' + response.status + ', content-type ' + contentType + ', body length ' + text.length;
    } catch (error) {
      lastError = error.message;
    }
    log('Key file not ready (attempt ' + attempt + '/' + KEY_RETRIES + '): ' + lastError);
    if (attempt < KEY_RETRIES) await sleep(KEY_RETRY_MS);
  }
  log('Giving up until the next production deploy: ' + lastError);
  return false;
}

async function collectSitemapUrls() {
  const index = await fetchText(INDEXNOW_SITEMAP_INDEX);
  if (index.response.status !== 200) {
    throw new Error('Sitemap index returned ' + index.response.status);
  }
  const sitemapLocs = extractLocs(index.text).filter(isCanonicalIndexNowUrl);
  const pageLocs = [];
  if (sitemapLocs.length === 0) {
    pageLocs.push(...extractLocs(index.text));
  } else {
    for (const sitemapUrl of sitemapLocs) {
      const sitemap = await fetchText(sitemapUrl);
      if (sitemap.response.status !== 200) {
        throw new Error(sitemapUrl + ' returned ' + sitemap.response.status);
      }
      pageLocs.push(...extractLocs(sitemap.text));
    }
  }
  const urls = canonicalSitemapUrls(pageLocs);
  if (urls.length === 0) throw new Error('No canonical sitemap URLs found');
  log('Sitemap contains ' + urls.length + ' canonical URLs');
  return urls;
}

async function hashPages(urls) {
  const hashes = {};
  let index = 0;
  async function worker() {
    while (index < urls.length) {
      const current = index++;
      const url = urls[current];
      try {
        const { response, text } = await fetchText(url);
        hashes[url] = response.status === 200
          ? createHash('sha256').update(text).digest('hex')
          : 'status:' + response.status;
      } catch (error) {
        hashes[url] = 'error:' + error.message;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(PAGE_CONCURRENCY, urls.length) }, worker));
  return hashes;
}

async function postIndexNow(urlList) {
  const payload = indexNowPayload(urlList);
  log('Submitting ' + urlList.length + ' URL(s) to ' + INDEXNOW_ENDPOINT);
  const { response, text } = await fetchText(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  log('IndexNow HTTP ' + response.status + (text ? ': ' + text.slice(0, 500) : ''));
  return response.status === 200 || response.status === 202;
}

async function main() {
  const environment = process.env.INDEXNOW_ENVIRONMENT || '';
  const state = process.env.INDEXNOW_STATE || '';
  const sha = process.env.INDEXNOW_SHA || '';
  const manual = process.env.INDEXNOW_MANUAL === '1';

  if (!manual && !isProductionIndexNowDeploy(environment, state)) {
    log('Skipping non-production deploy (environment=' + environment + ', state=' + state + ')');
    return;
  }

  readLocalKey();
  const snapshot = readSnapshot();
  if (sha && snapshot?.submittedSha === sha) {
    log('Already submitted for deploy ' + sha + ', skipping');
    return;
  }

  const keyLive = await waitForLiveKey();
  if (!keyLive) return;

  const urls = await collectSitemapUrls();
  const hashes = await hashPages(urls);
  const urlList = diffIndexNowUrls(hashes, snapshot?.hashes);
  if (urlList.length === 0) {
    log('No new or changed canonical URLs');
    writeSnapshot({ submittedSha: sha || snapshot?.submittedSha || null, hashes, host: INDEXNOW_HOST, origin: INDEXNOW_ORIGIN });
    return;
  }

  const accepted = await postIndexNow(urlList);
  if (!accepted) {
    log('IndexNow did not accept the submission; deploy stays unaffected');
    return;
  }

  writeSnapshot({
    submittedSha: sha || null,
    hashes,
    host: INDEXNOW_HOST,
    origin: INDEXNOW_ORIGIN,
    submittedAt: new Date().toISOString(),
    submittedCount: urlList.length,
  });
  log('Submission complete');
}

main().catch(error => {
  log('Failed without blocking deploy: ' + (error?.stack || error));
}).finally(() => {
  process.exitCode = 0;
});
