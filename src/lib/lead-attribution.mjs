// First-party attribution: no identifiers, cookies, browser storage or external requests.
// Only public page paths, campaign labels and the external referrer hostname are retained.
const label = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value) ? value.toLowerCase() : undefined;
const path = value => typeof value === 'string' && value.length <= 180 && /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*\/?$/.test(value) && !/^\/(?:en\/|de\/)?(?:admin|api)(?:\/|$)/.test(value) ? value : undefined;
const host = value => typeof value === 'string' && value.length <= 120 && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(value) ? value : undefined;
export function sanitizeAttribution(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result = {};
  const fields = { entry_path:path(value.entry_path), referrer_host:host(value.referrer_host), utm_source:label(value.utm_source), utm_medium:label(value.utm_medium), utm_campaign:label(value.utm_campaign) };
  for (const [key,item] of Object.entries(fields)) if (item) result[key]=item;
  return Object.keys(result).length ? result : null;
}
export function readAttribution(href, referrer = '') {
  const url = new URL(href);
  let external;
  try { const r = new URL(referrer); if (['http:','https:'].includes(r.protocol) && r.origin !== url.origin) external=r.hostname; } catch {}
  return sanitizeAttribution({entry_path:url.searchParams.get('vl_entry') || url.pathname,referrer_host:url.searchParams.get('vl_ref') || external,
    utm_source:url.searchParams.get('utm_source'),utm_medium:url.searchParams.get('utm_medium'),utm_campaign:url.searchParams.get('utm_campaign')});
}
export function carryAttribution(href, current, attribution) {
  const destination=new URL(href,current);
  const from=new URL(current);
  if(destination.origin!==from.origin || !path(destination.pathname) || destination.pathname===from.pathname || !attribution) return null;
  if(attribution.entry_path) destination.searchParams.set('vl_entry',attribution.entry_path);
  if(attribution.referrer_host) destination.searchParams.set('vl_ref',attribution.referrer_host);
  for(const key of ['utm_source','utm_medium','utm_campaign']) if(attribution[key]&&!destination.searchParams.has(key))destination.searchParams.set(key,attribution[key]);
  return destination.href;
}
