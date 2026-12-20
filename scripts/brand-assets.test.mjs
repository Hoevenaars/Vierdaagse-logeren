import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { BRAND_ASSETS } from '../src/lib/brand-assets.mjs';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p));
const text = (p) => read(p).toString('utf8');
const sha256 = (p) => createHash('sha256').update(read(p)).digest('hex');

const APPROVED_SHA256 = '186cb8b016c148a09862966856d419cdebac3cabfb0b524a39192fd18a4dd772';

function pngSize(buf) {
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'not a PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test('approved reference PNG is imported unmodified', () => {
  assert.equal(sha256('brand/master/logo-approved-reference.png'), APPROVED_SHA256);
});

test('provisional ZIP exports remain available for review', () => {
  for (const name of ['favicon.ico', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-64.png', 'icon-180.png', 'icon-192.png', 'icon-512.png']) {
    assert.equal(existsSync(join(root, 'brand/exports/provisional', name)), true, name);
  }
});

test('vector masters contain paths only, no embedded raster', () => {
  for (const file of ['brand/master/logo-master.svg', 'brand/master/logo-icon.svg', 'brand/master/logo-wordmark.svg']) {
    const svg = text(file);
    assert.match(svg, /<path /);
    assert.doesNotMatch(svg, /<image|base64|data:image/i);
  }
});

test('required export sizes exist', () => {
  const expected = {
    'brand/exports/final/favicon-16.png': [16, 16],
    'brand/exports/final/favicon-32.png': [32, 32],
    'brand/exports/final/favicon-48.png': [48, 48],
    'brand/exports/final/apple-touch-icon.png': [180, 180],
    'brand/exports/final/icon-192.png': [192, 192],
    'brand/exports/final/icon-512.png': [512, 512],
    'brand/exports/final/instagram-512.png': [512, 512],
    'brand/exports/final/og-image.png': [1200, 630],
    'public/apple-touch-icon.png': [180, 180],
    'public/icon-192.png': [192, 192],
    'public/icon-512.png': [512, 512],
    'public/og-image.png': [1200, 630],
  };
  for (const [file, [w, h]] of Object.entries(expected)) {
    const size = pngSize(read(file));
    assert.deepEqual(size, { width: w, height: h }, file);
  }
});

test('site, mail and SEO references use official centralized assets', () => {
  const layout = text('src/layouts/BaseLayout.astro');
  const assets = text('src/lib/brand-assets.mjs');
  const mail = text('src/lib/form-mail.mjs');
  const admin = text('public/admin/index.html');
  const notFound = text('src/pages/404.astro');
  const manifest = text('public/site.webmanifest');
  assert.match(assets, /\/brand\/logo-horizontal\.svg/);
  assert.match(assets, /\/favicon\.svg/);
  assert.match(assets, /\/apple-touch-icon\.png/);
  assert.match(assets, /\/og-image\.png/);
  assert.match(layout, /BRAND_ASSETS\.horizontalSvg/);
  assert.match(layout, /BRAND_ASSETS\.faviconSvg/);
  assert.match(layout, /BRAND_ASSETS\.appleTouchIcon/);
  assert.match(layout, /BRAND_ASSETS\.ogImage/);
  assert.match(mail, /\/brand\/logo-horizontal\.png/);
  assert.match(admin, /\/brand\/logo-horizontal\.svg/);
  assert.match(notFound, /\/brand\/logo-horizontal\.svg/);
  assert.match(manifest, /\/icon-192\.png/);
  assert.match(manifest, /\/icon-512\.png/);
  for (const file of ['src/layouts/BaseLayout.astro', 'src/lib/form-mail.mjs', 'public/admin/index.html', 'src/pages/404.astro']) {
    assert.doesNotMatch(text(file), /logo-icon-effen|logo-horizontaal/);
  }
});

test('AI and agent instructions forbid unofficial logo generation', () => {
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'brand/BRAND_RULES.md']) {
    const body = text(file);
    assert.match(body, /logo-approved-reference\.png|official logo|officiële logo/i);
    assert.match(body, /Never generate|nooit.*logo|Do not redraw|niet.*genereren/i);
  }
});

test('legacy house-logo files are no longer the public brand marks', () => {
  const svg = text('public/brand/logo-horizontal.svg');
  assert.match(svg, /#01321E/);
  assert.match(svg, /#F97502/);
  assert.doesNotMatch(svg, /Vierdaagse<\/text>|huisje/);
});

test('public brand copies exist', () => {
  for (const rel of Object.values(BRAND_ASSETS)) {
    const file = join(root, 'public', rel.replace(/^\//, ''));
    assert.equal(existsSync(file), true, rel);
  }
});
