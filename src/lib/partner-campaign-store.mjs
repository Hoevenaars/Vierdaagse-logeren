import { KERKLICHT_SEED, publicCampaignsForPlacement, seedCampaigns } from './partner-campaigns.mjs';

const TABLE = 'vierdaagse_partner_campaigns';
const COLUMNS = 'id,name,image_path,image_alt,label,title,description,date_label,cta_text,destination_url,confirmation_title,confirmation_description,confirmation_cta,confirmation_url,starts_at,ends_at,placement_homepage,placement_confirmation,enabled,impressions_homepage,clicks_homepage,impressions_confirmation,clicks_confirmation,created_at,updated_at';

function db() {
  const base = process.env.VIERDAAGSE_DB_URL;
  const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  const admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if (!base || !key || !admin) return null;
  return { base: base.replace(/\/$/, ''), key, admin };
}

function headers(store, extra = {}) {
  return {
    apikey: store.key,
    'x-vierdaagse-admin-key': store.admin,
    ...(store.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + store.key } : {}),
    ...extra,
  };
}

function timeoutSignal(ms) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    try {
      return AbortSignal.timeout(ms);
    } catch {
      // Sommige runtimes kennen AbortSignal.timeout niet of laten die aanroep mislukken.
    }
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

export async function listCampaigns() {
  const store = db();
  if (!store) return { source: 'seed', rows: seedCampaigns() };
  const url = new URL(store.base + '/rest/v1/' + TABLE);
  url.searchParams.set('select', COLUMNS);
  url.searchParams.set('order', 'created_at.desc');
  const response = await fetch(url, { headers: headers(store), redirect: 'error', signal: timeoutSignal(8000) });
  if (response.status === 404 || response.status === 406) return { source: 'seed', rows: seedCampaigns() };
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    if (/vierdaagse_partner_campaigns|schema cache|does not exist/i.test(body)) return { source: 'seed', rows: seedCampaigns() };
    throw new Error('campaigns_unavailable');
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('campaigns_unavailable');
  return { source: 'database', rows };
}

export async function publicCampaigns(placement, now = new Date()) {
  try {
    const listed = await listCampaigns();
    return { source: listed.source, campaigns: publicCampaignsForPlacement(listed.rows, placement, now) };
  } catch {
    // Een databasefout mag een uitgeschakelde campagne niet opnieuw tonen via de seed.
    return { source: 'database', campaigns: [] };
  }
}

export async function recordCampaignHit(id, placement, kind) {
  const store = db();
  if (!store) return false;
  const response = await fetch(store.base + '/rest/v1/rpc/vierdaagse_partner_campaign_hit', {
    method: 'POST',
    headers: headers(store, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ p_id: id, p_placement: placement, p_kind: kind }),
    redirect: 'error',
    signal: timeoutSignal(8000),
  });
  if (!response.ok) return false;
  const recorded = await response.json().catch(() => null);
  return recorded === true;
}

export async function saveCampaign(row, { create = false } = {}) {
  const store = db();
  if (!store) throw new Error('database_unavailable');
  const url = new URL(store.base + '/rest/v1/' + TABLE);
  if (!create) url.searchParams.set('id', 'eq.' + row.id);
  const response = await fetch(url, {
    method: create ? 'POST' : 'PATCH',
    headers: headers(store, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(create ? row : { ...row, updated_at: new Date().toISOString() }),
    redirect: 'error',
    signal: timeoutSignal(8000),
  });
  if (!response.ok) throw new Error('save_failed');
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1) throw new Error('save_failed');
  return rows[0];
}

export { KERKLICHT_SEED, COLUMNS };
