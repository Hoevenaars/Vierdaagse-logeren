import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { CAMPING_CITY_SLUGS, canonicalPagePath, isIndexablePath } from '../src/lib/seo-policy.mjs';
import { contentUpdatedOn, updatedLabel, localeFromPath, stayJumpLabel } from '../src/lib/content-dates.mjs';
import { INDEXNOW_KEY, INDEXNOW_KEY_FILE } from '../src/lib/indexnow.mjs';

const root = 'dist';
const site = 'https://www.vierdaagselogeren.nl';
const read = p => readFileSync(p, 'utf8');
const robots = read(join(root, 'robots.txt'));
assert.match(robots, /^User-agent: \*$/m);
assert.match(robots, /^Allow: \/$/m);
assert.match(robots, /^Disallow: \/admin\$$/m);
assert.match(robots, /^Disallow: \/studio\$$/m);
assert.match(robots, /^Disallow: \/api\$$/m);
assert.match(robots, /^Sitemap: https:\/\/www\.vierdaagselogeren\.nl\/sitemap-index\.xml$/m);
assert.equal(existsSync(join(root, INDEXNOW_KEY_FILE)), true, 'IndexNow key file missing from build');
assert.equal(read(join(root, INDEXNOW_KEY_FILE)), INDEXNOW_KEY, 'IndexNow key file body must be exactly the key');
assert.equal(robots.includes('Disallow: /' + INDEXNOW_KEY_FILE), false, 'robots.txt must not block the IndexNow key file');

const vercel = JSON.parse(read('vercel.json'));
assert.equal(vercel.trailingSlash, true, 'Vercel must redirect to trailing-slash URLs');
for (const rule of vercel.redirects) {
  assert.equal(rule.statusCode, 301, 'Redirect must be 301: ' + rule.source);
  if (rule.destination.startsWith('https://www.vierdaagselogeren.nl')) {
    assert.equal(new URL(rule.destination).pathname, canonicalPagePath(new URL(rule.destination).pathname), 'Domain redirect destination needs trailing slash: ' + rule.destination);
  } else if (rule.destination.startsWith('/')) {
    assert.equal(rule.destination, canonicalPagePath(rule.destination), 'Internal redirect destination needs trailing slash: ' + rule.destination);
  }
}

const sitemapFiles = readdirSync(root).filter(x => /^sitemap-\d+\.xml$/.test(x));
assert.ok(sitemapFiles.length, 'No generated sitemap');
const locs = sitemapFiles.flatMap(file => [...read(join(root, file)).matchAll(/<loc>(.*?)<\/loc>/gs)].map(m => m[1]));
assert.ok(locs.length > 0, 'Empty sitemap');
const unique = new Set(locs);
assert.equal(unique.size, locs.length, 'Duplicate sitemap entries');
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
const htmlAt = path => {
  const dir = join(root, path.replace(/^\//, ''));
  const file = join(dir, 'index.html');
  const alt = dir.replace(/\/$/, '') + '.html';
  assert.ok(existsSync(file) || existsSync(alt), 'Missing static page ' + path);
  return read(existsSync(file) ? file : alt);
};
const metadata = html => ({
  links: [...html.matchAll(/<link\b[^>]*>/g)].map(m => attrs(m[0])),
  meta: [...html.matchAll(/<meta\b[^>]*>/g)].map(m => attrs(m[0])),
  title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim(),
  hrefs: [...html.matchAll(/href="(\/[^"]*)"/g)].map(m => m[1]),
});
const entries = new Map();
const titles = new Map();
for (const loc of locs) {
  const u = new URL(loc);
  assert.equal(u.origin, site);
  assert.equal(u.pathname, canonicalPagePath(u.pathname), 'Sitemap URL must use trailing slash: ' + loc);
  assert.ok(isIndexablePath(u.pathname), 'Excluded path in sitemap ' + loc);
  const m = metadata(htmlAt(u.pathname));
  assert.equal(m.links.find(x => x.rel === 'canonical')?.href, loc, 'Canonical mismatch ' + loc);
  assert.ok(m.title, 'Missing title ' + loc);
  assert.ok(m.meta.find(x => x.name === 'description')?.content?.trim(), 'Missing description ' + loc);
  assert.ok(!m.meta.some(x => x.name === 'robots' && x.content?.includes('noindex')), 'Noindex in sitemap ' + loc);
  const alternates = Object.fromEntries(m.links.filter(x => x.rel === 'alternate' && x.hreflang).map(x => [x.hreflang, x.href]));
  for (const l of ['nl', 'en', 'de', 'x-default']) assert.ok(unique.has(alternates[l]), 'Missing alternate ' + l + ' ' + loc);
  assert.equal(alternates['x-default'], alternates.nl);
  const selfLang = u.pathname.startsWith('/en/') ? 'en' : u.pathname.startsWith('/de/') ? 'de' : 'nl';
  assert.equal(alternates[selfLang], loc, 'Missing self-referencing hreflang ' + loc);
  for (const href of Object.values(alternates)) {
    assert.equal(new URL(href).pathname, canonicalPagePath(new URL(href).pathname), 'hreflang URL must use trailing slash: ' + href);
  }
  for (const href of m.hrefs) {
    if (href.startsWith('/_') || href.includes('.') || href.startsWith('/admin') || href.startsWith('/api')) continue;
    const pathOnly = href.split('?')[0].split('#')[0];
    if (pathOnly === '/') continue;
    assert.ok(pathOnly.endsWith('/'), 'Internal link missing trailing slash on ' + loc + ': ' + href);
  }
  entries.set(loc, alternates);
  if (!titles.has(m.title)) titles.set(m.title, []);
  titles.get(m.title).push(loc);
}
for (const [loc, alternates] of entries) {
  for (const l of ['nl', 'en', 'de']) assert.deepEqual(entries.get(alternates[l]), alternates, 'Nonreciprocal language links ' + loc);
}

for (const prefix of ['', '/en', '/de']) {
  const path = prefix + '/verblijf-zoeken/';
  assert.ok(!unique.has(site + path), 'Duplicate signup in sitemap');
  assert.ok(metadata(htmlAt(path)).meta.some(x => x.name === 'robots' && x.content?.includes('noindex')), 'Missing signup noindex ' + path);
}

for (const slug of CAMPING_CITY_SLUGS) {
  for (const prefix of ['', '/en', '/de']) {
    const loc = site + prefix + '/campings/' + slug + '/';
    assert.ok(unique.has(loc), 'City camping page missing from sitemap: ' + loc);
  }
}

assert.ok(unique.has(site + '/verblijf-aanbieden/'), 'Provider landing missing from sitemap');
assert.ok(unique.has(site + '/campings/'), 'Campings overview missing from sitemap');
assert.ok(unique.has(site + '/hotels-bb/'), 'Hotels page missing from sitemap');
assert.ok(unique.has(site + '/particuliere-verhuur/'), 'Private stays page missing from sitemap');

const home = metadata(htmlAt('/'));
for (const href of ['/campings/', '/campings/nijmegen/', '/hotels-bb/', '/particuliere-verhuur/']) {
  assert.ok(home.hrefs.includes(href), 'Homepage missing crawlable link ' + href);
}

const providerHtml = htmlAt('/campings/hatertse-weide-nijmegen/');
assert.ok(metadata(providerHtml).meta.some(x => x.name === 'robots' && x.content?.includes('noindex')), 'Unverified provider pages must stay noindex');
assert.ok(!unique.has(site + '/campings/hatertse-weide-nijmegen/'), 'Unverified provider page must stay out of the sitemap');

const nijmegen = metadata(htmlAt('/campings/nijmegen/'));
assert.match(nijmegen.title ?? '', /Camping Nijmegen/i);
assert.ok(!nijmegen.meta.some(x => x.name === 'robots' && x.content?.includes('noindex')), 'Dutch Nijmegen camping page must be indexable');

for (const loc of unique) {
  const path = new URL(loc).pathname;
  const html = htmlAt(path);
  const expected = contentUpdatedOn(path);
  const modified = [...html.matchAll(/"dateModified"\s*:\s*"([^"]+)"/g)].map(m => m[1]);
  if (expected) {
    assert.ok(modified.includes(expected), 'Missing matching dateModified on ' + loc);
    assert.ok(modified.every(value => value === expected), 'Conflicting dateModified on ' + loc);
    assert.match(html, new RegExp(updatedLabel(expected, localeFromPath(path)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'Missing visible update date on ' + loc);
  } else {
    assert.equal(modified.length, 0, 'Unexpected dateModified on undated page ' + loc);
  }
}

for (const prefix of ['', '/en', '/de']) {
  for (const path of [prefix + '/campings/', prefix + '/hotels-bb/']) {
    const html = htmlAt(path);
    const locale = localeFromPath(path);
    assert.match(html, /href="#zoekverblijf"/, 'Missing stay jump on ' + path);
    assert.match(html, new RegExp(stayJumpLabel(locale)), 'Missing stay jump label on ' + path);
    assert.match(html, /id="zoekverblijf"/, 'Missing existing stay form on ' + path);
  }
}

const duplicateTitles = [...titles].filter(([, urls]) => urls.length > 1);
if (duplicateTitles.length) console.warn('Duplicate title candidates:', JSON.stringify(duplicateTitles));
console.log('SEO audit passed: ' + locs.length + ' canonical, indexable sitemap URLs with reciprocal language links.');
