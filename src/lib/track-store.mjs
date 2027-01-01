import { sanitizeAttribution } from './lead-attribution.mjs';
import { isTrackEvent } from './track-events.mjs';

const TABLE = 'vierdaagse_track_events';

function db() {
  const base = process.env.VIERDAAGSE_DB_URL;
  const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  const write = process.env.VIERDAAGSE_DB_WRITE_KEY;
  const admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if (!base || !key) return null;
  return { base: base.replace(/\/$/, ''), key, write, admin };
}

function headers(store, extra = {}, role = 'write') {
  const secret = role === 'admin' ? store.admin : store.write;
  const headerName = role === 'admin' ? 'x-vierdaagse-admin-key' : 'x-vierdaagse-write-key';
  return {
    apikey: store.key,
    ...(secret ? { [headerName]: secret } : {}),
    ...(store.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + store.key } : {}),
    ...extra,
  };
}

function missingSchema(status, body) {
  return status === 404 || status === 406 || /vierdaagse_track_events|schema cache|does not exist|attribution_capture/i.test(body || '');
}

export async function recordTrackEvent(input) {
  const store = db();
  if (!store?.write) return { stored: false, reason: 'unavailable' };
  if (!isTrackEvent(input?.event)) return { stored: false, reason: 'invalid' };
  const row = {
    event: input.event,
    path: typeof input.path === 'string' ? input.path.slice(0, 180) : null,
    kind: input.kind === 'walker' || input.kind === 'provider' ? input.kind : null,
    attribution: sanitizeAttribution(input.attribution),
  };
  try {
    const response = await fetch(store.base + '/rest/v1/' + TABLE, {
      method: 'POST',
      headers: headers(store, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify(row),
      redirect: 'error',
      signal: AbortSignal.timeout(2500),
    });
    if (response.ok) return { stored: true };
    const body = await response.text().catch(() => '');
    if (missingSchema(response.status, body)) return { stored: false, reason: 'schema_missing' };
    console.error('track_store_failed', response.status);
    return { stored: false, reason: 'rejected' };
  } catch {
    console.error('track_store_failed');
    return { stored: false, reason: 'unavailable' };
  }
}

export async function loadTrackEvents({ since } = {}) {
  const store = db();
  if (!store?.admin) return { available: false, rows: [] };
  const rows = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const url = new URL(store.base + '/rest/v1/' + TABLE);
    url.searchParams.set('select', 'created_at,event,path,kind,attribution');
    url.searchParams.set('order', 'created_at.asc');
    url.searchParams.set('offset', String(offset));
    url.searchParams.set('limit', '1000');
    if (since) url.searchParams.set('created_at', 'gte.' + since);
    const response = await fetch(url, { headers: headers(store, {}, 'admin'), redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      const body = await response.text().catch(() => '');
      if (missingSchema(response.status, body)) return { available: false, rows: [] };
      throw new Error('track_events_unavailable');
    }
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error('track_events_unavailable');
    rows.push(...batch);
    if (batch.length < 1000) break;
  }
  return { available: true, rows };
}

export function conversionReport(events, signups = []) {
  const counts = { landing: 0, page_view: 0, form_started: 0, form_submitted: 0, signup_completed: 0 };
  const first = new Map();
  const last = new Map();
  for (const event of events || []) {
    if (counts[event.event] != null) counts[event.event] += 1;
    if (event.event !== 'landing' && event.event !== 'signup_completed') continue;
    const attribution = sanitizeAttribution(event.attribution);
    bump(first, attribution?.first, event.event);
    bump(last, attribution?.last_non_direct || attribution?.last, event.event);
  }
  const walkerSignups = signups.filter(row => row.kind === 'walker').length;
  const providerSignups = signups.filter(row => row.kind === 'provider').length;
  const recorded = signups.filter(row => sanitizeAttribution(row.attribution)).length;
  const landings = counts.landing;
  const completed = counts.signup_completed || (walkerSignups + providerSignups);
  return {
    counts,
    walkerSignups,
    providerSignups,
    recorded,
    coveragePct: signups.length ? percent(recorded, signups.length) : '—',
    conversionPct: landings ? percent(completed, landings) : '—',
    formStartPct: landings ? percent(counts.form_started, landings) : '—',
    first: rowsFrom(first),
    last: rowsFrom(last),
  };
}

function bump(map, touch, event) {
  const key = [touch?.source || 'direct', touch?.medium || '—', touch?.campaign || '—'].join('\u0000');
  const row = map.get(key) || { source: touch?.source || 'direct', medium: touch?.medium || '—', campaign: touch?.campaign || '—', landings: 0, signups: 0 };
  if (event === 'landing') row.landings += 1;
  if (event === 'signup_completed') row.signups += 1;
  map.set(key, row);
}

function rowsFrom(map) {
  return [...map.values()]
    .map(row => ({ ...row, conversionPct: row.landings ? percent(row.signups, row.landings) : '—' }))
    .sort((a, b) => b.signups - a.signups || b.landings - a.landings || a.source.localeCompare(b.source, 'nl'));
}

function percent(part, total) {
  return (Math.round((part / total) * 1000) / 10).toFixed(1).replace('.', ',') + '%';
}
