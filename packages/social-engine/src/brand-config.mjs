/** Per-brand social engine configuration.
 *  Vierdaagse Logeren is the default and keeps the current production identity,
 *  tables, env names, dashboard settings ID and kill-switch semantics.
 *  Other brands stay unpublished until the owner fills accounts and turns Studio on.
 */

const freeze = value => Object.freeze(value);

const VIERDAAGSE_DASHBOARD = freeze({
  settingsId: 'instagram:machine-settings:v1',
  defaultMode: 'off',
  defaultSettings: freeze({
    mode: 'off',
    activatedAt: null,
    postsPerWeek: 3,
    days: freeze([1, 3, 5]),
    time: '19:00',
    walkerPercent: 80,
    formatMix: freeze({ photo: 60, carousel: 30, graphic: 10 }),
    horizonDays: 30,
    sourceMode: 'website',
    language: 'nl',
    owner: 'uninitialized',
    updatedAt: null,
  }),
});

function adopterDashboard(brandId) {
  return freeze({
    settingsId: brandId + ':machine-settings:v1',
    defaultMode: 'off',
    defaultSettings: freeze({
      ...VIERDAAGSE_DASHBOARD.defaultSettings,
      days: freeze([1, 3, 5]),
      formatMix: freeze({ photo: 60, carousel: 30, graphic: 10 }),
    }),
  });
}

function adopterStorage(prefix) {
  return freeze({
    studioTable: prefix + '_social_studio',
    mediaTable: prefix + '_social_media',
    dbUrlEnv: 'SOCIAL_DB_URL',
    dbPublishableKeyEnv: 'SOCIAL_DB_PUBLISHABLE_KEY',
    dbAdminKeyEnv: 'SOCIAL_DB_ADMIN_KEY',
  });
}

function adopterPlatforms() {
  return freeze({
    instagram: freeze({ enabled: false, feed: false, stories: false, username: '' }),
    facebook: freeze({ enabled: false, feed: false, stories: false }),
  });
}

export const BRAND_CONFIGS = freeze({
  'vierdaagse-logeren': freeze({
    brandId: 'vierdaagse-logeren',
    brandName: 'Vierdaagse Logeren',
    siteUrl: 'https://www.vierdaagselogeren.nl',
    ownedHosts: freeze(['www.vierdaagselogeren.nl', 'vierdaagselogeren.nl']),
    locales: freeze(['nl', 'en', 'de']),
    timezone: 'Europe/Amsterdam',
    displayDomain: 'vierdaagselogeren.nl',
    storyHeadline: 'Op zoek naar een overnachting?',
    contactEmail: 'contact@vierdaagselogeren.nl',
    studioPath: '/studio/',
    utmCampaign: 'organic_social',
    platforms: freeze({
      instagram: freeze({ enabled: true, feed: true, stories: true, username: 'vierdaagselogeren' }),
      facebook: freeze({ enabled: true, feed: false, stories: true }),
    }),
    storage: freeze({
      studioTable: 'vierdaagse_social_studio',
      mediaTable: 'vierdaagse_social_media',
      dbUrlEnv: 'VIERDAAGSE_DB_URL',
      dbPublishableKeyEnv: 'VIERDAAGSE_DB_PUBLISHABLE_KEY',
      dbAdminKeyEnv: 'VIERDAAGSE_ADMIN_DB_KEY',
    }),
    contentSources: freeze({ type: 'website-repo', inventory: 'vierdaagse' }),
    templates: freeze({
      tokens: freeze({ deep: '#04342c', teal: '#0f6e56', sand: '#f5efe1', orange: '#ef9f27' }),
    }),
    dashboard: VIERDAAGSE_DASHBOARD,
  }),
  kerklicht: freeze({
    brandId: 'kerklicht',
    brandName: 'Kerklicht',
    siteUrl: 'https://www.kerklicht.nl',
    ownedHosts: freeze(['www.kerklicht.nl', 'kerklicht.nl']),
    locales: freeze(['nl']),
    timezone: 'Europe/Amsterdam',
    displayDomain: 'kerklicht.nl',
    storyHeadline: 'Meer informatie',
    contactEmail: '',
    studioPath: '/studio/',
    utmCampaign: 'organic_social',
    platforms: adopterPlatforms(),
    storage: adopterStorage('kerklicht'),
    contentSources: freeze({ type: 'website-repo', inventory: 'kerklicht' }),
    templates: freeze({ tokens: freeze({}) }),
    dashboard: adopterDashboard('kerklicht'),
  }),
  buitengast: freeze({
    brandId: 'buitengast',
    brandName: 'Buitengast',
    siteUrl: 'https://www.buitengast.nl',
    ownedHosts: freeze(['www.buitengast.nl', 'buitengast.nl']),
    locales: freeze(['nl', 'en', 'de']),
    timezone: 'Europe/Amsterdam',
    displayDomain: 'buitengast.nl',
    storyHeadline: 'Meer informatie',
    contactEmail: '',
    studioPath: '/studio/',
    utmCampaign: 'organic_social',
    platforms: adopterPlatforms(),
    storage: adopterStorage('buitengast'),
    contentSources: freeze({ type: 'website-repo', inventory: 'buitengast' }),
    templates: freeze({ tokens: freeze({}) }),
    dashboard: adopterDashboard('buitengast'),
  }),
  'kerkje-van-persingen': freeze({
    brandId: 'kerkje-van-persingen',
    brandName: 'Kerkje van Persingen',
    siteUrl: 'https://kerkjepersingen.nl',
    ownedHosts: freeze(['kerkjepersingen.nl', 'www.kerkjepersingen.nl']),
    locales: freeze(['nl']),
    timezone: 'Europe/Amsterdam',
    displayDomain: 'kerkjepersingen.nl',
    storyHeadline: 'Meer informatie',
    contactEmail: '',
    studioPath: '/studio/',
    utmCampaign: 'organic_social',
    platforms: adopterPlatforms(),
    storage: adopterStorage('kerkje_van_persingen'),
    contentSources: freeze({ type: 'website-repo', inventory: 'kerkje-van-persingen' }),
    templates: freeze({ tokens: freeze({}) }),
    dashboard: adopterDashboard('kerkje-van-persingen'),
  }),
  cruisestarter: freeze({
    brandId: 'cruisestarter',
    brandName: 'CruiseStarter',
    siteUrl: 'https://cruisestarter.nl',
    ownedHosts: freeze(['cruisestarter.nl', 'www.cruisestarter.nl']),
    locales: freeze(['nl', 'en']),
    timezone: 'Europe/Amsterdam',
    displayDomain: 'cruisestarter.nl',
    storyHeadline: 'Meer informatie',
    contactEmail: 'contact@cruisestarter.nl',
    studioPath: '/studio/',
    utmCampaign: 'cruisestarter',
    platforms: freeze({
      instagram: freeze({ enabled: false, feed: false, stories: false, username: 'cruisestarter' }),
      facebook: freeze({ enabled: false, feed: false, stories: false }),
    }),
    storage: adopterStorage('cruisestarter'),
    contentSources: freeze({ type: 'website-repo', inventory: 'cruisestarter' }),
    templates: freeze({ tokens: freeze({}) }),
    dashboard: adopterDashboard('cruisestarter'),
  }),
});

export const DEFAULT_BRAND_ID = 'vierdaagse-logeren';

const registered = new Map();

export function registerBrandConfig(config) {
  if (!config || typeof config.brandId !== 'string' || !/^[a-z0-9-]{2,60}$/.test(config.brandId)) {
    throw new Error('Ongeldige merkconfiguratie.');
  }
  if (config.brandId === DEFAULT_BRAND_ID) throw new Error('Vierdaagse-configuratie is vast.');
  registered.set(config.brandId, freeze(config));
  return registered.get(config.brandId);
}

export function loadBrandConfig(env = process.env) {
  const requested = String(env.SOCIAL_BRAND_ID || DEFAULT_BRAND_ID).trim() || DEFAULT_BRAND_ID;
  const base = registered.get(requested) || BRAND_CONFIGS[requested];
  if (!base) throw new Error('Onbekend social merk: ' + requested);
  const campaign = String(env.SOCIAL_UTM_CAMPAIGN || base.utmCampaign).trim() || base.utmCampaign;
  const siteUrl = String(env.SOCIAL_SITE_URL || base.siteUrl).trim();
  const username = String(env.SOCIAL_INSTAGRAM_USERNAME || base.platforms.instagram.username || '').trim().replace(/^@/, '').toLowerCase();
  return freeze({
    ...base,
    siteUrl,
    utmCampaign: campaign,
    platforms: freeze({
      instagram: freeze({ ...base.platforms.instagram, username }),
      facebook: freeze({ ...base.platforms.facebook }),
    }),
  });
}

export function brandId(env = process.env) {
  return loadBrandConfig(env).brandId;
}

export function instagramUsername(env = process.env) {
  return loadBrandConfig(env).platforms.instagram.username;
}

export function studioTable(env = process.env) {
  return loadBrandConfig(env).storage.studioTable;
}

export function mediaTable(env = process.env) {
  return loadBrandConfig(env).storage.mediaTable;
}

export function platformEnabled(channel, surface, env = process.env) {
  const platform = loadBrandConfig(env).platforms[channel];
  return Boolean(platform?.enabled && platform?.[surface]);
}
