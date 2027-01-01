import test from 'node:test';
import assert from 'node:assert/strict';
import { BRAND_CONFIGS, DEFAULT_BRAND_ID, loadBrandConfig, platformEnabled, registerBrandConfig } from '../packages/social-engine/src/brand-config.mjs';
import { loadBrandConfig as loadFromPackage, tagSocialUrl } from '../packages/social-engine/src/index.mjs';
import { DEFAULT_SETTINGS, SETTINGS_ID, defaultMachineSettings, machineSettings, settingsId } from '../packages/social-engine/src/machine-settings.mjs';
import { dashboardInfrastructureEnabled, liveUnifiedEnabled, signedMediaUrl } from '../packages/social-engine/src/unified-publisher.mjs';
import { socialCaption } from '../packages/social-engine/src/social-editorial.mjs';
import { TOPICS } from '../packages/social-engine/src/content-pillars.mjs';
import { BRAND_ID } from '../packages/social-engine/src/engine.mjs';
import { publicationSnapshot } from '../packages/social-engine/src/publish-approval.mjs';
import { digest } from '../packages/social-engine/src/publish-approval.mjs';
import { ownerSuppliedRightsAudit } from '../packages/social-engine/src/rights.mjs';

test('default brand is Vierdaagse and keeps production identity, tables and dashboard ID', () => {
  const config = loadBrandConfig({});
  assert.equal(DEFAULT_BRAND_ID, 'vierdaagse-logeren');
  assert.equal(config.brandId, 'vierdaagse-logeren');
  assert.equal(config.brandName, 'Vierdaagse Logeren');
  assert.equal(config.siteUrl, 'https://www.vierdaagselogeren.nl');
  assert.deepEqual(config.locales, ['nl', 'en', 'de']);
  assert.equal(config.platforms.instagram.username, 'vierdaagselogeren');
  assert.equal(config.platforms.instagram.enabled, true);
  assert.equal(config.platforms.instagram.feed, true);
  assert.equal(config.platforms.instagram.stories, true);
  assert.equal(config.platforms.facebook.enabled, true);
  assert.equal(config.platforms.facebook.feed, false);
  assert.equal(config.platforms.facebook.stories, true);
  assert.equal(config.storage.studioTable, 'vierdaagse_social_studio');
  assert.equal(config.storage.mediaTable, 'vierdaagse_social_media');
  assert.equal(config.storage.dbUrlEnv, 'VIERDAAGSE_DB_URL');
  assert.equal(config.storage.dbPublishableKeyEnv, 'VIERDAAGSE_DB_PUBLISHABLE_KEY');
  assert.equal(config.storage.dbAdminKeyEnv, 'VIERDAAGSE_ADMIN_DB_KEY');
  assert.equal(config.dashboard.settingsId, 'instagram:machine-settings:v1');
  assert.equal(SETTINGS_ID, 'instagram:machine-settings:v1');
  assert.equal(settingsId({}), 'instagram:machine-settings:v1');
  assert.equal(BRAND_ID, 'vierdaagse-logeren');
  assert.equal(config.dashboard.defaultMode, 'off');
  assert.deepEqual(defaultMachineSettings({}), DEFAULT_SETTINGS);
  assert.equal(machineSettings(null).mode, 'off');
  assert.equal(machineSettings(null).time, '19:00');
});

test('unknown brand fails closed; adopter brands default Studio to off and platforms disabled', () => {
  assert.throws(() => loadBrandConfig({ SOCIAL_BRAND_ID: 'unknown-brand' }), /Onbekend social merk/);
  for (const id of ['kerklicht', 'buitengast', 'kerkje-van-persingen', 'cruisestarter']) {
    const config = loadBrandConfig({ SOCIAL_BRAND_ID: id });
    assert.equal(config.brandId, id);
    assert.equal(config.dashboard.defaultMode, 'off');
    assert.equal(config.dashboard.defaultSettings.mode, 'off');
    assert.notEqual(config.dashboard.settingsId, 'instagram:machine-settings:v1');
    assert.equal(config.platforms.instagram.enabled, false);
    assert.equal(config.platforms.facebook.enabled, false);
    assert.equal(platformEnabled('instagram', 'feed', { SOCIAL_BRAND_ID: id }), false);
    assert.equal(platformEnabled('facebook', 'stories', { SOCIAL_BRAND_ID: id }), false);
    assert.equal(machineSettings(null).mode, 'off');
  }
  assert.equal(BRAND_CONFIGS.kerklicht.siteUrl, 'https://www.kerklicht.nl');
  assert.equal(BRAND_CONFIGS.buitengast.siteUrl, 'https://www.buitengast.nl');
  assert.equal(BRAND_CONFIGS['kerkje-van-persingen'].siteUrl, 'https://kerkjepersingen.nl');
  assert.equal(BRAND_CONFIGS.cruisestarter.siteUrl, 'https://cruisestarter.nl');
  assert.equal(BRAND_CONFIGS.cruisestarter.platforms.instagram.username, 'cruisestarter');
});

test('package entry and registered adopter config stay isolated from Vierdaagse', () => {
  assert.equal(loadFromPackage({}).brandId, 'vierdaagse-logeren');
  registerBrandConfig({
    ...BRAND_CONFIGS.cruisestarter,
    brandId: 'demo-adopter',
    siteUrl: 'https://demo.example',
    ownedHosts: ['demo.example'],
    dashboard: { ...BRAND_CONFIGS.cruisestarter.dashboard, settingsId: 'demo-adopter:machine-settings:v1' },
  });
  const demo = loadBrandConfig({ SOCIAL_BRAND_ID: 'demo-adopter' });
  assert.equal(demo.dashboard.defaultMode, 'off');
  assert.equal(tagSocialUrl('https://demo.example/nl/', { source: 'instagram', content: 'guide_nl', config: demo }).includes('utm_medium=social'), true);
  assert.throws(() => registerBrandConfig({ brandId: 'vierdaagse-logeren' }), /vast/);
});

test('Vierdaagse dashboard flags and signed media origin stay identical', () => {
  const env = {
    VERCEL_ENV: 'production',
    SOCIAL_DASHBOARD_CONTROL: '1',
    SOCIAL_DASHBOARD_LOCKDOWN: '0',
    SOCIAL_LIVE_PUBLISH: '0',
    SOCIAL_UNIFIED_LIVE: '0',
    SOCIAL_PUBLISH_PAUSED: '1',
    SOCIAL_PUBLISH_MEDIA_KEY: 'x'.repeat(32),
    SOCIAL_UNIFIED_ACCOUNT_ID: '123',
    SOCIAL_PUBLICATION_NOT_BEFORE: '2026-12-24T11:00:00Z',
    META_UNIFIED_ACCESS_TOKEN: 'mock',
  };
  assert.equal(dashboardInfrastructureEnabled(env), true);
  for (const patch of [{ VERCEL_ENV: 'preview' }, { SOCIAL_DASHBOARD_LOCKDOWN: '1' }, { SOCIAL_DASHBOARD_CONTROL: '' }, { SOCIAL_LIVE_PUBLISH: '1' }, { SOCIAL_UNIFIED_LIVE: '1' }, { SOCIAL_PUBLISH_PAUSED: '0' }, { META_UNIFIED_ACCESS_TOKEN: '' }]) {
    assert.equal(dashboardInfrastructureEnabled({ ...env, ...patch }), false);
  }
  assert.equal(liveUnifiedEnabled({ ...env, SOCIAL_STORIES_PAUSED: '1' }), true);
  const url = new URL(signedMediaUrl('instagram-job:post-1', 'instagram-asset:post-1:0', 'x'.repeat(48), 1000000000));
  assert.equal(url.origin, 'https://www.vierdaagselogeren.nl');
  assert.equal(url.pathname, '/api/social-publish-media/');
});

test('Vierdaagse editorial captions stay identical and untagged', () => {
  for (const topic of TOPICS) {
    const caption = socialCaption(topic);
    assert.match(caption, /VierdaagseLogeren\.nl/);
    assert.doesNotMatch(caption, /utm_/);
    assert.doesNotMatch(caption, /https?:\/\//i);
  }
});

test('Vierdaagse publication snapshot still accepts the existing brand and Instagram-only posts', () => {
  const bytes = Buffer.from('render-bytes');
  const post = {
    id: 'post-1',
    brandId: 'vierdaagse-logeren',
    batchId: 'batch',
    format: 'photo',
    caption: 'Caption',
    platforms: ['instagram'],
    status: 'scheduled',
    contentVersion: 1,
    renderHash: digest(bytes),
    renderPath: '/tmp/one.png',
    visualGate: { ok: true },
    contentGate: { ok: true },
    media: ['photo'],
    sourcePhotoId: 'photo',
  };
  const state = { media: [{ id: 'photo', hash: 'abc', rightsAudit: ownerSuppliedRightsAudit('abc') }] };
  const snapshot = publicationSnapshot(state, post, () => bytes);
  assert.equal(snapshot.caption, 'Caption');
  assert.deepEqual(snapshot.platforms, ['instagram']);
});
