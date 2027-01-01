// Cookieless first-party attribution: no identifiers, cookies, browser storage or external requests.
// First and last non-direct touches travel on internal links. Direct visits never overwrite last non-direct.
import {
  normalizeCampaign,
  normalizeMedium,
  normalizeSource,
  normalizeUtmValue,
  partnerSourceFromHost,
} from './utm.mjs';

export const ATTRIBUTION_VERSION = 2;
const CHANNELS = new Set(['utm', 'click', 'organic', 'referral', 'direct']);
const CAPTURE = new Set(['recorded', 'unavailable', 'rejected']);
const OWN_HOSTS = [
  'vierdaagselogeren.nl',
  'vierdaagsekamperen.nl',
  '4daagsekamperen.nl',
  'vierdaagsecampingplaats.nl',
  '4daagsebedden.nl',
  '4daagseovernachting.nl',
  'campingpersingen.nl',
  'vierdaagseblaar.nl',
];

const path = value => typeof value === 'string' && value.length <= 180 && /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*\/?$/.test(value) && !/^\/(?:en\/|de\/)?(?:admin|api|studio)(?:\/|$)/.test(value) ? value : undefined;
const host = value => typeof value === 'string' && value.length <= 120 && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(value) ? value : undefined;
const flag = value => value === '1' || value === 1 || value === true ? '1' : undefined;

export function isOwnHost(hostname) {
  if (!hostname) return false;
  const bare = String(hostname).replace(/^www\./, '').toLowerCase();
  return OWN_HOSTS.includes(bare);
}

export function organicName(hostname) {
  if (!hostname) return null;
  const bare = String(hostname).replace(/^www\./, '').toLowerCase();
  if (/^google\.[a-z.]+$/.test(bare)) return 'google';
  if (bare === 'bing.com') return 'bing';
  if (bare === 'duckduckgo.com') return 'duckduckgo';
  if (bare === 'ecosia.org') return 'ecosia';
  if (bare === 'search.yahoo.com' || bare === 'yahoo.com') return 'yahoo';
  if (bare === 'search.brave.com') return 'brave';
  return null;
}

function emptyTouch() {
  return {
    source: undefined,
    medium: undefined,
    campaign: undefined,
    content: undefined,
    term: undefined,
    fbclid: undefined,
    gclid: undefined,
    referrer_host: undefined,
    landing_page: undefined,
    channel: 'direct',
  };
}

export function sanitizeTouch(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const channel = CHANNELS.has(value.channel) ? value.channel : undefined;
  const touch = {
    source: normalizeSource(value.source ?? value.utm_source),
    medium: normalizeMedium(value.medium ?? value.utm_medium),
    campaign: normalizeCampaign(value.campaign ?? value.utm_campaign),
    content: normalizeUtmValue(value.content ?? value.utm_content),
    term: normalizeUtmValue(value.term ?? value.utm_term),
    fbclid: flag(value.fbclid),
    gclid: flag(value.gclid),
    referrer_host: host(value.referrer_host),
    landing_page: path(value.landing_page ?? value.entry_path),
    channel: channel || inferChannel(value),
  };
  if (!touch.channel) return null;
  const result = {};
  for (const [key, item] of Object.entries(touch)) if (item) result[key] = item;
  return Object.keys(result).length ? result : null;
}

function inferChannel(value) {
  if (normalizeSource(value.source ?? value.utm_source) || normalizeMedium(value.medium ?? value.utm_medium) || normalizeCampaign(value.campaign ?? value.utm_campaign) || normalizeUtmValue(value.content ?? value.utm_content)) return 'utm';
  if (flag(value.fbclid) || flag(value.gclid)) return 'click';
  if (host(value.referrer_host) && organicName(value.referrer_host)) return 'organic';
  if (host(value.referrer_host)) return 'referral';
  if (path(value.landing_page ?? value.entry_path) || value.channel === 'direct') return 'direct';
  return undefined;
}

export function isDirectTouch(touch) {
  return !touch || touch.channel === 'direct' || (!touch.source && !touch.medium && !touch.campaign && !touch.referrer_host && !touch.fbclid && !touch.gclid);
}

export function classifyVisit({ href, referrer = '', landing } = {}) {
  let url;
  try { url = new URL(href); } catch { return sanitizeTouch({ ...emptyTouch(), landing_page: path(landing), channel: 'direct' }); }
  const landingPage = path(landing || url.pathname);
  let external;
  try {
    const ref = new URL(referrer);
    if (['http:', 'https:'].includes(ref.protocol) && ref.origin !== url.origin && !isOwnHost(ref.hostname)) external = host(ref.hostname.toLowerCase());
  } catch {}
  const utm = {
    source: normalizeSource(url.searchParams.get('utm_source')),
    medium: normalizeMedium(url.searchParams.get('utm_medium')),
    campaign: normalizeCampaign(url.searchParams.get('utm_campaign')),
    content: normalizeUtmValue(url.searchParams.get('utm_content')),
    term: normalizeUtmValue(url.searchParams.get('utm_term')),
  };
  const fbclid = url.searchParams.get('fbclid') ? '1' : undefined;
  const gclid = url.searchParams.get('gclid') ? '1' : undefined;
  if (utm.source || utm.medium || utm.campaign || utm.content || utm.term) {
    return sanitizeTouch({ ...utm, fbclid, gclid, referrer_host: external, landing_page: landingPage, channel: 'utm' });
  }
  if (fbclid || gclid) {
    return sanitizeTouch({ fbclid, gclid, referrer_host: external, landing_page: landingPage, channel: 'click', source: fbclid ? 'facebook' : 'google', medium: 'cpc' });
  }
  if (external) {
    const organic = organicName(external);
    if (organic) return sanitizeTouch({ source: organic, medium: 'organic', referrer_host: external, landing_page: landingPage, channel: 'organic' });
    const partner = partnerSourceFromHost(external);
    return sanitizeTouch({ source: partner || external, medium: 'referral', referrer_host: external, landing_page: landingPage, channel: 'referral' });
  }
  return sanitizeTouch({ source: 'direct', landing_page: landingPage, channel: 'direct' });
}

function readCarriedTouch(params, prefix) {
  return sanitizeTouch({
    source: params.get(prefix + 's'),
    medium: params.get(prefix + 'm'),
    campaign: params.get(prefix + 'c'),
    content: params.get(prefix + 'o'),
    term: params.get(prefix + 't'),
    fbclid: params.get(prefix + 'fb'),
    gclid: params.get(prefix + 'gc'),
    referrer_host: params.get(prefix + 'r'),
    landing_page: params.get(prefix + 'p'),
    channel: params.get(prefix + 'h'),
  });
}

function writeCarriedTouch(params, prefix, touch) {
  if (!touch) return;
  const map = { s: touch.source, m: touch.medium, c: touch.campaign, o: touch.content, t: touch.term, fb: touch.fbclid, gc: touch.gclid, r: touch.referrer_host, p: touch.landing_page, h: touch.channel };
  for (const [key, value] of Object.entries(map)) if (value) params.set(prefix + key, value);
}

export function applyVisit(existing, visit) {
  const current = existing && existing.first && existing.last ? existing : null;
  const nextVisit = sanitizeTouch(visit) || sanitizeTouch({ channel: 'direct', source: 'direct' });
  if (!current) return packAttribution(nextVisit, nextVisit, nextVisit);
  if (isDirectTouch(nextVisit)) {
    return packAttribution(current.first, current.last_non_direct || current.last, current.last_non_direct || current.first);
  }
  return packAttribution(current.first, nextVisit, nextVisit);
}

function packAttribution(first, last, lastNonDirect) {
  const packed = {
    v: ATTRIBUTION_VERSION,
    first: sanitizeTouch(first),
    last: sanitizeTouch(last),
    last_non_direct: sanitizeTouch(lastNonDirect),
  };
  return withLegacyFields(packed);
}

function withLegacyFields(attribution) {
  if (!attribution?.first) return attribution;
  const first = attribution.first;
  const last = attribution.last_non_direct || attribution.last || first;
  attribution.entry_path = first.landing_page;
  attribution.referrer_host = first.referrer_host;
  if (last.source && last.source !== 'direct') attribution.utm_source = last.source;
  if (last.medium) attribution.utm_medium = last.medium;
  if (last.campaign) attribution.utm_campaign = last.campaign;
  if (last.content) attribution.utm_content = last.content;
  return attribution;
}

export function sanitizeAttribution(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (value.v === ATTRIBUTION_VERSION || value.first || value.last) {
    const first = sanitizeTouch(value.first) || sanitizeTouch(value);
    const last = sanitizeTouch(value.last) || first;
    const lastNonDirect = sanitizeTouch(value.last_non_direct) || (isDirectTouch(last) ? first : last);
    if (!first) return null;
    const packed = packAttribution(first, last, lastNonDirect);
    return JSON.stringify(packed).length <= 3500 ? packed : null;
  }
  const legacy = {};
  const fields = {
    entry_path: path(value.entry_path),
    referrer_host: host(value.referrer_host),
    utm_source: normalizeSource(value.utm_source),
    utm_medium: normalizeMedium(value.utm_medium),
    utm_campaign: normalizeCampaign(value.utm_campaign),
    utm_content: normalizeUtmValue(value.utm_content),
  };
  for (const [key, item] of Object.entries(fields)) if (item) legacy[key] = item;
  if (!Object.keys(legacy).length) return null;
  const touch = sanitizeTouch({
    source: legacy.utm_source,
    medium: legacy.utm_medium,
    campaign: legacy.utm_campaign,
    content: legacy.utm_content,
    referrer_host: legacy.referrer_host,
    landing_page: legacy.entry_path,
  });
  return packAttribution(touch, touch, touch);
}

export function parseAttributionCapture(value) {
  return CAPTURE.has(value) ? value : null;
}

export function captureState(raw, sanitized) {
  if (sanitized) return 'recorded';
  if (raw != null && raw !== '') return 'rejected';
  return 'unavailable';
}

export function readAttribution(href, referrer = '') {
  let url;
  try { url = new URL(href); } catch { return null; }
  const params = url.searchParams;
  const carriedFirst = readCarriedTouch(params, 'vl_f') || (params.get('vl_entry') || params.get('vl_ref') ? sanitizeTouch({
    landing_page: params.get('vl_entry'),
    referrer_host: params.get('vl_ref'),
    source: params.get('utm_source'),
    medium: params.get('utm_medium'),
    campaign: params.get('utm_campaign'),
    content: params.get('utm_content'),
  }) : null);
  const carriedLast = readCarriedTouch(params, 'vl_l');
  const visit = classifyVisit({ href, referrer, landing: params.get('vl_entry') || url.pathname });
  const existing = carriedFirst ? packAttribution(carriedFirst, carriedLast || carriedFirst, carriedLast || carriedFirst) : null;
  if (existing && isInternalContinuation(url, referrer) && isDirectTouch(visit) && !hasFreshCampaign(url)) {
    return existing;
  }
  return sanitizeAttribution(applyVisit(existing, visit));
}

function isInternalContinuation(url, referrer) {
  if (url.searchParams.get('vl_entry') || url.searchParams.get('vl_fs') || url.searchParams.get('vl_fp')) return true;
  try {
    const ref = new URL(referrer);
    return ref.origin === url.origin;
  } catch {
    return false;
  }
}

function hasFreshCampaign(url) {
  return ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].some(key => url.searchParams.get(key));
}

export function isLandingVisit(href, referrer = '') {
  let url;
  try { url = new URL(href); } catch { return false; }
  if (!path(url.pathname)) return false;
  if (url.searchParams.get('vl_entry') || url.searchParams.get('vl_fp')) return false;
  try {
    const ref = new URL(referrer);
    if (ref.origin === url.origin) return false;
  } catch {}
  return true;
}

export function carryAttribution(href, current, attribution) {
  const destination = new URL(href, current);
  const from = new URL(current);
  if (destination.origin !== from.origin || !path(destination.pathname) || destination.pathname === from.pathname || !attribution) return null;
  const state = sanitizeAttribution(attribution);
  if (!state) return null;
  if (state.entry_path) destination.searchParams.set('vl_entry', state.entry_path);
  if (state.referrer_host) destination.searchParams.set('vl_ref', state.referrer_host);
  writeCarriedTouch(destination.searchParams, 'vl_f', state.first);
  writeCarriedTouch(destination.searchParams, 'vl_l', state.last_non_direct || state.last);
  const last = state.last_non_direct || state.last;
  if (last?.channel === 'utm') {
    if (last.source && !destination.searchParams.has('utm_source')) destination.searchParams.set('utm_source', last.source);
    if (last.medium && !destination.searchParams.has('utm_medium')) destination.searchParams.set('utm_medium', last.medium);
    if (last.campaign && !destination.searchParams.has('utm_campaign')) destination.searchParams.set('utm_campaign', last.campaign);
    if (last.content && !destination.searchParams.has('utm_content')) destination.searchParams.set('utm_content', last.content);
  }
  return destination.href;
}

export function attributionSummary(attribution) {
  const state = sanitizeAttribution(attribution);
  if (!state) return '';
  const first = state.first || {};
  const last = state.last_non_direct || state.last || {};
  const firstLabel = [first.source, first.medium, first.campaign, first.referrer_host].filter(Boolean).join(' / ') || 'direct/onbekend';
  const lastLabel = [last.source, last.medium, last.campaign, last.referrer_host].filter(Boolean).join(' / ') || firstLabel;
  const landing = first.landing_page || state.entry_path || 'onbekend';
  if (firstLabel === lastLabel) return 'Herkomst: ' + firstLabel + ' · Landing: ' + landing;
  return 'Eerste: ' + firstLabel + ' · Laatste: ' + lastLabel + ' · Landing: ' + landing;
}
