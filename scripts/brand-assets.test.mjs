import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';
import {
  BRAND_ALIAS_ASSETS,
  BRAND_ALLOWLIST,
  BRAND_ASSETS,
  BRAND_SOCIAL,
  assertNoGeneratedLogo,
  brandAbsoluteUrl,
  isOfficialBrandAsset,
  loadContentMachineLogo,
  officialBrandAsset,
} from '../src/lib/brand-assets.mjs';
const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p));
const text = (p) => read(p).toString('utf8');
const sha256 = (p) => createHash('sha256').update(read(p)).digest('hex');

const APPROVED_SHA256 = '186cb8b016c148a09862966856d419cdebac3cabfb0b524a39192fd18a4dd772';
const MASTER_HASHES = {
  'brand/master/logo-approved-reference.png': APPROVED_SHA256,
  'brand/master/logo-master.svg': 'b87e39b002446630ce6a9234bdd426d520bd516a499b829f1857536f8fe977c6',
  'brand/master/logo-icon.svg': '445c8b9a999e73b310b749992d2ab5cd77d83cdcb95e11f0b4e0fe4feb3aa7b8',
  'brand/master/logo-wordmark.svg': '5b51c89589ef9f21f167973758fa18b61c09bd7546d2f93d6700e792fca34189',
};

const PUBLIC_COPIES = {
  'brand/exports/final/logo-horizontal.svg': 'public/brand/logo-horizontal.svg',
  'brand/exports/final/logo-horizontal.png': 'public/brand/logo-horizontal.png',
  'brand/exports/final/logo-horizontal-dark.svg': 'public/brand/logo-horizontal-dark.svg',
  'brand/exports/final/logo-stacked.svg': 'public/brand/logo-stacked.svg',
  'brand/exports/final/logo-icon.svg': 'public/brand/logo-icon.svg',
  'brand/exports/final/logo-icon.svg#favicon': 'public/favicon.svg',
  'brand/exports/final/favicon.ico': 'public/favicon.ico',
  'brand/exports/final/apple-touch-icon.png': 'public/apple-touch-icon.png',
  'brand/exports/final/icon-192.png': 'public/icon-192.png',
  'brand/exports/final/icon-512.png': 'public/icon-512.png',
  'brand/exports/final/og-image.png': 'public/og-image.png',
  'brand/exports/final/logo-horizontal.svg#alias': 'public/logos/logo-horizontaal.svg',
  'brand/exports/final/logo-horizontal.png#alias': 'public/logos/logo-horizontaal.png',
  'brand/exports/final/logo-icon.svg#alias': 'public/logos/logo-icon-effen.svg',
};

function pngSize(buf) {
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'not a PNG');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function icoSizes(buf) {
  assert.equal(buf.readUInt16LE(0), 0);
  assert.equal(buf.readUInt16LE(2), 1);
  const count = buf.readUInt16LE(4);
  const sizes = [];
  for (let i = 0; i < count; i += 1) {
    const offset = 6 + i * 16;
    sizes.push([buf[offset] || 256, buf[offset + 1] || 256]);
  }
  return sizes;
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

test('approved reference PNG is imported unmodified', () => {
  assert.equal(sha256('brand/master/logo-approved-reference.png'), APPROVED_SHA256);
});

test('master brand files stay pinned until the owner approves a change', () => {
  for (const [file, hash] of Object.entries(MASTER_HASHES)) {
    assert.equal(sha256(file), hash, file);
  }
  const fidelity = JSON.parse(text('brand/VECTOR_FIDELITY.json'));
  assert.equal(fidelity.vector_status, 'candidate_pending_owner_approval');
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
    assert.match(svg, /#01321E/);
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

test('favicon.ico contains the official 16, 32 and 48 frames', () => {
  assert.deepEqual(icoSizes(read('public/favicon.ico')), [[16, 16], [32, 32], [48, 48]]);
  assert.deepEqual(icoSizes(read('brand/exports/final/favicon.ico')), [[16, 16], [32, 32], [48, 48]]);
  assert.equal(sha256('brand/exports/final/favicon-16.png'), '977c7182aabd8a4f567a1f5a984a21c355b9955f88edfd6536656b2377b26fd5');
});

test('public copies match the official export library', () => {
  for (const [sourceKey, dest] of Object.entries(PUBLIC_COPIES)) {
    const source = sourceKey.split('#')[0];
    assert.equal(existsSync(join(root, dest)), true, dest);
    assert.equal(sha256(source), sha256(dest), `${source} -> ${dest}`);
  }
  assert.equal(sha256('src/lib/brand-assets.mjs'), sha256('public/brand/brand-assets.mjs'));
});

test('Instagram avatar is ready in the export library and unpublished', () => {
  assert.equal(BRAND_SOCIAL.instagramAvatarExport, 'brand/exports/final/instagram-512.png');
  assert.equal(BRAND_SOCIAL.instagramAvatarPublicPath, null);
  assert.equal(existsSync(join(root, BRAND_SOCIAL.instagramAvatarExport)), true);
  assert.notEqual(sha256(BRAND_SOCIAL.instagramAvatarExport), sha256('brand/exports/final/icon-512.png'));
  assert.equal(existsSync(join(root, 'public/brand/instagram-512.png')), false);
  assert.equal(existsSync(join(root, 'public/instagram-512.png')), false);
});

test('site, mail, admin, 404 and SEO references use official centralized assets', () => {
  const layout = text('src/layouts/BaseLayout.astro');
  const assets = text('src/lib/brand-assets.mjs');
  const mail = text('src/lib/form-mail.mjs');
  const admin = text('public/admin/index.html');
  const adminBrand = text('public/admin/brand.js');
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
  assert.match(layout, /BRAND_OG\.width/);
  assert.match(layout, /BRAND_OG\.height/);
  assert.match(layout, /BRAND_OG\.alt/);
  assert.match(layout, /INSTAGRAM_ACCOUNT\.url/);
  assert.match(layout, /instagram\.com\/vierdaagselogeren|INSTAGRAM_ACCOUNT/);
  assert.match(mail, /officialBrandAsset\('horizontalPng'\)/);
  assert.match(mail, /brandAbsoluteUrl/);
  assert.match(admin, /\/admin\/brand\.js/);
  assert.match(admin, /data-brand-logo/);
  assert.match(adminBrand, /officialBrandAsset\('horizontalSvg'\)/);
  assert.match(adminBrand, /\/brand\/brand-assets\.mjs/);
  assert.match(notFound, /BRAND_ASSETS\.horizontalSvg/);
  assert.match(notFound, /BRAND_ASSETS\.faviconSvg/);
  assert.match(notFound, /BRAND_ASSETS\.appleTouchIcon/);
  assert.match(manifest, new RegExp(BRAND_ASSETS.icon192.replaceAll('.', '\\.')));
  assert.match(manifest, new RegExp(BRAND_ASSETS.icon512.replaceAll('.', '\\.')));
  for (const file of ['src/layouts/BaseLayout.astro', 'src/lib/form-mail.mjs', 'public/admin/index.html', 'public/admin/brand.js', 'src/pages/404.astro']) {
    assert.doesNotMatch(text(file), /logo-icon-effen|logo-horizontaal|generated[-_ ]logo|ai[-_ ]logo/i);
  }
});

test('built pages do not introduce deviant logo implementations', () => {
  const dist = join(root, 'dist');
  if (!existsSync(dist)) return;
  const htmlFiles = walk(dist).filter((file) => file.endsWith('.html'));
  assert.ok(htmlFiles.length > 0);
  for (const file of htmlFiles) {
    const body = readFileSync(file, 'utf8');
    const rel = relative(dist, file);
    assert.doesNotMatch(body, /logo-icon-effen|logo-horizontaal|huisje-logo|generated-logo/i, rel);
    if (body.includes('http-equiv="refresh"')) continue;
    if (rel === 'admin/index.html' || rel.endsWith('.html')) {
      if (body.includes('<img') && /logo/i.test(body)) {
        assert.match(body, /\/brand\/logo-horizontal\.svg/, rel);
      }
    }
  }
});

test('AI and agent instructions forbid unofficial logo generation', () => {
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'brand/BRAND_RULES.md', 'docs/agent-rules.md']) {
    const body = text(file);
    assert.match(body, /logo-approved-reference\.png|official logo|officiële logo|officiële merkbestanden/i);
    assert.match(body, /Never generate|nooit.*logo|Do not redraw|niet.*genereren|nooit zelfstandig/i);
    assert.match(body, /BRAND_ASSETS|allowlist|centrale merkbibliotheek|brand-assets\.mjs/i);
  }
});

test('technical allowlist rejects unofficial logos and generated marks', () => {
  assert.equal(isOfficialBrandAsset(BRAND_ASSETS.horizontalSvg), true);
  assert.equal(isOfficialBrandAsset('/generated/logo.svg'), false);
  assert.equal(officialBrandAsset('horizontalPng'), '/brand/logo-horizontal.png');
  assert.equal(loadContentMachineLogo(), '/brand/logo-horizontal.png');
  assert.equal(brandAbsoluteUrl(BRAND_ASSETS.horizontalPng), 'https://www.vierdaagselogeren.nl/brand/logo-horizontal.png');
  assert.throws(() => officialBrandAsset('missing'), /Unknown brand asset/);
  assert.throws(() => brandAbsoluteUrl('/tmp/logo.svg'), /Unofficial brand asset/);
  assert.throws(() => assertNoGeneratedLogo('data:image/svg+xml;base64,abc'), /must not generate/);
  assert.throws(() => assertNoGeneratedLogo('/uploads/new-logo.png'), /Unofficial brand asset/);
  assert.equal(assertNoGeneratedLogo(BRAND_ASSETS.iconSvg), BRAND_ASSETS.iconSvg);
  for (const path of Object.values(BRAND_ASSETS)) {
    assert.equal(BRAND_ALLOWLIST.includes(path), true, path);
    assert.equal(existsSync(join(root, 'public', path.replace(/^\//, ''))), true, path);
  }
  for (const path of Object.values(BRAND_ALIAS_ASSETS)) {
    assert.equal(isOfficialBrandAsset(path), true, path);
  }
});

test('mutation policy source rejects autonomous logo changes', () => {
  const policy = text('packages/mutation-policy/src/policy.ts');
  assert.match(policy, /field === 'logo'/);
  assert.match(policy, /brand_asset/);
  assert.match(policy, /decision: 'reject'/);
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
