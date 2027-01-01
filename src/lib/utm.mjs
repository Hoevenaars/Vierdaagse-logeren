// Central UTM and campaign-label normalisation. No cookies, no identifiers.
const SOURCE_ALIAS = {
  ig: 'instagram',
  insta: 'instagram',
  instagram: 'instagram',
  'instagram.com': 'instagram',
  'l.instagram.com': 'instagram',
  fb: 'facebook',
  facebook: 'facebook',
  'facebook.com': 'facebook',
  'm.facebook.com': 'facebook',
  'l.facebook.com': 'facebook',
  meta: 'facebook',
  google: 'google',
  'google.com': 'google',
  'google.nl': 'google',
  bing: 'bing',
  'bing.com': 'bing',
  kerklicht: 'kerklicht',
  'kerklicht.nl': 'kerklicht',
  'www.kerklicht.nl': 'kerklicht',
  vierdaagselogeren: 'vierdaagselogeren',
  'vierdaagselogeren.nl': 'vierdaagselogeren',
  'www.vierdaagselogeren.nl': 'vierdaagselogeren',
};

const MEDIUM_ALIAS = {
  socialmedia: 'social',
  'social-media': 'social',
  'social_media': 'social',
  sm: 'social',
  ppc: 'cpc',
  paid: 'cpc',
  paid_social: 'paid_social',
  paidsocial: 'paid_social',
  e_mail: 'email',
  mail: 'email',
  e_mailmarketing: 'email',
  referral: 'referral',
  referrer: 'referral',
  organic: 'organic',
  banner: 'banner',
};

const LABEL = /^[a-z0-9][a-z0-9._-]{0,79}$/;

export function normalizeUtmValue(value) {
  if (typeof value !== 'string') return undefined;
  const clean = value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().toLowerCase().replace(/\s+/g, '_');
  if (!clean || clean.includes('@') || clean.includes('://')) return undefined;
  const aliased = SOURCE_ALIAS[clean] || clean;
  return LABEL.test(aliased) ? aliased : undefined;
}

export function normalizeMedium(value) {
  const label = normalizeUtmValue(value);
  if (!label) return undefined;
  return MEDIUM_ALIAS[label] || label;
}

export function normalizeSource(value) {
  return normalizeUtmValue(value);
}

export function normalizeCampaign(value) {
  return normalizeUtmValue(value);
}

export function normalizeUtm(input = {}) {
  const source = normalizeSource(input.utm_source ?? input.source);
  const medium = normalizeMedium(input.utm_medium ?? input.medium);
  const campaign = normalizeCampaign(input.utm_campaign ?? input.campaign);
  const content = normalizeUtmValue(input.utm_content ?? input.content);
  const term = normalizeUtmValue(input.utm_term ?? input.term);
  const result = {};
  if (source) result.utm_source = source;
  if (medium) result.utm_medium = medium;
  if (campaign) result.utm_campaign = campaign;
  if (content) result.utm_content = content;
  if (term) result.utm_term = term;
  return result;
}

export function campaignSearch(input = {}) {
  const utm = normalizeUtm(input);
  const params = new URLSearchParams();
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    if (utm[key]) params.set(key, utm[key]);
  }
  return params;
}

/** Keep partner and cross-site links on the same lowercase UTM vocabulary. */
export function withNormalizedUtm(href) {
  try {
    const url = new URL(href);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const next = normalizeUtm({
      utm_source: url.searchParams.get('utm_source'),
      utm_medium: url.searchParams.get('utm_medium'),
      utm_campaign: url.searchParams.get('utm_campaign'),
      utm_content: url.searchParams.get('utm_content'),
      utm_term: url.searchParams.get('utm_term'),
    });
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      if (next[key]) url.searchParams.set(key, next[key]);
      else url.searchParams.delete(key);
    }
    return url.href;
  } catch {
    return null;
  }
}

export function partnerSourceFromHost(host) {
  if (!host) return null;
  const bare = String(host).replace(/^www\./, '').toLowerCase();
  if (bare === 'kerklicht.nl') return 'kerklicht';
  if (bare === 'vierdaagselogeren.nl') return 'vierdaagselogeren';
  return null;
}
