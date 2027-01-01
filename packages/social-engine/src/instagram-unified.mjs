/** Unified Login is intentionally read-only until the durable publishing
 * pipeline and owner activation have been separately reviewed.
 */
import { loadBrandConfig } from './brand-config.mjs';

export const UNIFIED_GRAPH_HOST = 'https://graph.facebook.com';
export const UNIFIED_GRAPH_VERSION = 'v27.0';
const USERNAME = loadBrandConfig().platforms.instagram.username;
const MAX_PAGES = 20;
const messages = Object.freeze({
  not_configured: 'Unified Login-token ontbreekt.',
  invalid_credentials: 'Meta heeft het token of de toegangsrechten geweigerd.',
  unavailable: 'Meta is tijdelijk niet bereikbaar.',
  invalid_response: 'Meta gaf een ongeldige accountrespons.',
  account_not_assigned: 'Het juiste Instagram-account is niet toegewezen aan deze koppeling.',
  ambiguous_account: 'Het doelaccount is niet eenduidig.',
  incomplete_results: 'Niet alle toegewezen accounts konden worden gecontroleerd.',
});

export function unifiedConfigured(env = process.env) {
  return typeof env.META_UNIFIED_ACCESS_TOKEN === 'string' && env.META_UNIFIED_ACCESS_TOKEN.trim() !== '';
}

function status(code, details = {}) {
  const connected = code === 'connected';
  return {
    provider: 'unified_login',
    username: USERNAME,
    profileUrl: USERNAME ? 'https://www.instagram.com/'+USERNAME+'/' : null,
    configured: code !== 'not_configured',
    connected,
    status: code,
    userId: connected ? details.userId : null,
    businessId: connected ? details.businessId : null,
    source: 'env',
    expiresAt: null, // No expiry is inferred from token presence.
    oauthReady: false,
    livePublish: false,
    graphHost: UNIFIED_GRAPH_HOST,
    error: connected ? null : messages[code],
  };
}

function fail(code) {
  return Object.assign(new Error(messages[code]), { code });
}

async function graphGet(path, params, token, fetchImpl) {
  const url = new URL(UNIFIED_GRAPH_HOST + '/' + UNIFIED_GRAPH_VERSION + '/' + path);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw fail('unavailable');
  }
  let payload;
  try { payload = await response.json(); } catch { throw fail('invalid_response'); }
  if (!response.ok || payload?.error) {
    if ([401, 403].includes(response.status) || [10, 190, 200].includes(Number(payload?.error?.code))) {
      throw fail('invalid_credentials');
    }
    throw fail('unavailable');
  }
  return payload;
}

const validId = value => typeof value === 'string' && /^\d{1,40}$/.test(value);

export async function validateUnifiedInstagram({ env = process.env, fetchImpl = fetch } = {}) {
  if (!unifiedConfigured(env)) return status('not_configured');
  const token = env.META_UNIFIED_ACCESS_TOKEN.trim();
  try {
    const business = await graphGet('me', { fields: 'client_business_id' }, token, fetchImpl);
    if (!validId(business?.client_business_id)) throw fail('invalid_response');
    const matches = new Map();
    const seen = new Set();
    let after;
    for (let page = 0; page < MAX_PAGES; page++) {
      const payload = await graphGet('me/assigned_instagram_accounts', {
        fields: 'id,username',
        ...(after ? { after } : {}),
      }, token, fetchImpl);
      if (!Array.isArray(payload?.data)) throw fail('invalid_response');
      for (const row of payload.data) {
        if (!validId(row?.id) || typeof row.username !== 'string') throw fail('invalid_response');
        if (row.username.toLowerCase() === USERNAME) matches.set(row.id, row);
      }
      if (!payload.paging?.next) {
        if (!matches.size) return status('account_not_assigned');
        if (matches.size !== 1) return status('ambiguous_account');
        return status('connected', { userId: matches.keys().next().value, businessId: business.client_business_id });
      }
      // Never follow a URL returned by a provider: only reuse the cursor on our fixed host.
      after = payload.paging?.cursors?.after;
      if (typeof after !== 'string' || !after || after.length > 4096 || seen.has(after)) throw fail('incomplete_results');
      seen.add(after);
    }
    return status('incomplete_results');
  } catch (error) {
    return status(Object.hasOwn(messages, error?.code) ? error.code : 'unavailable');
  }
}

// Read-only release preflight: verify the same quota endpoint as the worker.
// Never create a media container, change permissions or publish from this check.
export async function inspectUnifiedPublicationQuota({env=process.env,fetchImpl=fetch}={}) {
  const account=await validateUnifiedInstagram({env,fetchImpl});
  if (!account.connected) return {connected:false,accountId:null,status:account.status,quota:null};
  try {
    const payload=await graphGet(account.userId+'/content_publishing_limit',{fields:'quota_usage,config'},env.META_UNIFIED_ACCESS_TOKEN.trim(),fetchImpl);
    const q=payload?.data?.[0], used=q?.quota_usage, limit=q?.config?.quota_total;
    if (!Number.isInteger(used) || used<0 || !Number.isInteger(limit) || limit<=0) throw fail('invalid_response');
    return {connected:true,accountId:account.userId,status:used<limit?'quota_available':'quota_exhausted',quota:{used,limit}};
  } catch(error) {
    return {connected:true,accountId:account.userId,status:Object.hasOwn(messages,error?.code)?error.code:'unavailable',quota:null};
  }
}
