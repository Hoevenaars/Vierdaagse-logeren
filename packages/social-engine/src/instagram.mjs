/** Instagram Login connection for @vierdaagselogeren.
 *  Live publishing stays off unless SOCIAL_LIVE_PUBLISH=1 and a matching token exists.
 */

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { INSTAGRAM_ACCOUNT } from '../../../src/lib/social-accounts.mjs';
import { unifiedConfigured } from './instagram-unified.mjs';
import { storePath } from './store.mjs';
import { loadBrandConfig } from './brand-config.mjs';

export const INSTAGRAM_GRAPH_HOST = 'https://graph.instagram.com';
export const INSTAGRAM_GRAPH_VERSION = 'v25.0';
export const INSTAGRAM_SCOPES = Object.freeze([
  'instagram_business_basic',
  'instagram_business_content_publish',
]);

const USERNAME = loadBrandConfig().platforms.instagram.username || INSTAGRAM_ACCOUNT.username;

export function instagramConnectionPath() {
  return process.env.INSTAGRAM_CONNECTION_PATH
    || join(dirname(storePath()), 'instagram-connection.json');
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error && error.code === 'ENOENT') return null;
    throw error;
  }
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(value, null, 2));
  renameSync(temp, path);
}

export function readStoredInstagramConnection(path = instagramConnectionPath()) {
  const stored = readJson(path);
  if (!stored || typeof stored !== 'object') return null;
  if (typeof stored.accessToken !== 'string' || !stored.accessToken) return null;
  if (typeof stored.userId !== 'string' || !stored.userId) return null;
  return stored;
}

export function writeStoredInstagramConnection(connection, path = instagramConnectionPath()) {
  writeJson(path, {
    username: USERNAME,
    userId: String(connection.userId),
    accessToken: String(connection.accessToken),
    tokenType: connection.tokenType || 'bearer',
    expiresAt: connection.expiresAt || null,
    connectedAt: connection.connectedAt || new Date().toISOString(),
    source: connection.source || 'oauth',
  });
  return publicInstagramStatus();
}

export function instagramCredentials() {
  // Unified tokens are not interchangeable with Instagram Login tokens.
  if (unifiedConfigured()) return null;
  const envToken = String(process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  const envUserId = String(process.env.INSTAGRAM_USER_ID || '').trim();
  if (envToken && envUserId) {
    return {
      username: USERNAME,
      userId: envUserId,
      accessToken: envToken,
      source: 'env',
    };
  }
  const stored = readStoredInstagramConnection();
  if (!stored) return null;
  if (stored.username && stored.username !== USERNAME) return null;
  return {
    username: USERNAME,
    userId: stored.userId,
    accessToken: stored.accessToken,
    source: stored.source || 'oauth',
    expiresAt: stored.expiresAt || null,
  };
}

export function publicInstagramStatus() {
  const credentials = instagramCredentials();
  const appId = String(process.env.INSTAGRAM_APP_ID || '').trim();
  const appSecret = String(process.env.INSTAGRAM_APP_SECRET || '').trim();
  return {
    username: USERNAME,
    profileUrl: INSTAGRAM_ACCOUNT.url,
    connected: Boolean(credentials),
    userId: credentials?.userId || null,
    source: credentials?.source || null,
    expiresAt: credentials?.expiresAt || null,
    oauthReady: Boolean(appId && appSecret),
    livePublish: process.env.SOCIAL_LIVE_PUBLISH === '1' && Boolean(credentials),
    graphHost: INSTAGRAM_GRAPH_HOST,
  };
}

export function instagramRedirectUri(host) {
  const value = String(host || '');
  if (value === '127.0.0.1:4177' || value === 'localhost:4177') {
    return 'http://127.0.0.1:4177/api/social-instagram-callback';
  }
  return loadBrandConfig().siteUrl.replace(/\/$/, '') + '/api/social-instagram-callback';
}

function oauthSecret() {
  return String(process.env.INSTAGRAM_APP_SECRET || process.env.VIERDAAGSE_ADMIN_SESSION_KEY || 'local-instagram-oauth').trim();
}

export function issueInstagramOAuthState(now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({
    n: randomBytes(16).toString('base64url'),
    iat: now,
    exp: now + 10 * 60 * 1000,
  })).toString('base64url');
  const sig = createHmac('sha256', oauthSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyInstagramOAuthState(state, now = Date.now()) {
  if (typeof state !== 'string' || !state.includes('.')) return false;
  const [payload, sig] = state.split('.');
  const expected = createHmac('sha256', oauthSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number(parsed.exp) > now;
  } catch {
    return false;
  }
}

export function instagramAuthorizeUrl({ redirectUri, state }) {
  const appId = String(process.env.INSTAGRAM_APP_ID || '').trim();
  if (!appId) throw new Error('INSTAGRAM_APP_ID ontbreekt.');
  const url = new URL('https://www.instagram.com/oauth/authorize');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', INSTAGRAM_SCOPES.join(','));
  url.searchParams.set('state', state);
  url.searchParams.set('enable_fb_login', 'false');
  return url.href;
}

async function readJsonResponse(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text || 'Ongeldig Instagram-antwoord' };
  }
}

export async function exchangeInstagramCode({ code, redirectUri, fetchImpl = fetch }) {
  const appId = String(process.env.INSTAGRAM_APP_ID || '').trim();
  const appSecret = String(process.env.INSTAGRAM_APP_SECRET || '').trim();
  if (!appId || !appSecret) throw new Error('Instagram-appgegevens ontbreken.');
  const body = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code: String(code || '').replace(/#_$/, ''),
  });
  const shortLived = await fetchImpl('https://api.instagram.com/oauth/access_token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  const shortPayload = await readJsonResponse(shortLived);
  const short = Array.isArray(shortPayload.data) ? shortPayload.data[0] : shortPayload;
  if (!shortLived.ok || !short?.access_token) {
    throw new Error(shortPayload.error_message || shortPayload.error?.message || 'Instagram-token uitwisselen mislukt.');
  }
  const longUrl = new URL(`${INSTAGRAM_GRAPH_HOST}/access_token`);
  longUrl.searchParams.set('grant_type', 'ig_exchange_token');
  longUrl.searchParams.set('client_secret', appSecret);
  longUrl.searchParams.set('access_token', short.access_token);
  const longLived = await fetchImpl(longUrl, {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  const longPayload = await readJsonResponse(longLived);
  const accessToken = longPayload.access_token || short.access_token;
  const profile = await fetchInstagramProfile(accessToken, fetchImpl);
  if (profile.username !== USERNAME) {
    throw new Error(`Dit Instagram-account is @${profile.username}, niet @${USERNAME}.`);
  }
  const expiresIn = Number(longPayload.expires_in || 0);
  return writeStoredInstagramConnection({
    userId: String(profile.id || short.user_id),
    accessToken,
    tokenType: longPayload.token_type || 'bearer',
    expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    source: 'oauth',
  });
}

export async function fetchInstagramProfile(accessToken, fetchImpl = fetch) {
  const url = new URL(`${INSTAGRAM_GRAPH_HOST}/${INSTAGRAM_GRAPH_VERSION}/me`);
  url.searchParams.set('fields', 'id,username');
  url.searchParams.set('access_token', accessToken);
  const response = await fetchImpl(url, {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  const payload = await readJsonResponse(response);
  if (!response.ok || !payload.username) {
    throw new Error(payload.error?.message || 'Instagram-profiel ophalen mislukt.');
  }
  return { id: String(payload.id), username: String(payload.username).replace(/^@/, '').toLowerCase() };
}

export function buildInstagramPublishCalls(post, credentials = instagramCredentials()) {
  const imageUrl = post.renderUrl || post.media?.[0];
  const userId = credentials?.userId || '{ig-user-id}';
  return [
    {
      platform: 'instagram',
      method: 'POST',
      url: `${INSTAGRAM_GRAPH_HOST}/${INSTAGRAM_GRAPH_VERSION}/${userId}/media`,
      body: { image_url: imageUrl, caption: post.caption },
      live: false,
      username: USERNAME,
    },
    {
      platform: 'instagram',
      method: 'POST',
      url: `${INSTAGRAM_GRAPH_HOST}/${INSTAGRAM_GRAPH_VERSION}/${userId}/media_publish`,
      body: { creation_id: '{container-id}' },
      live: false,
      username: USERNAME,
    },
  ];
}

export async function publishInstagramImage({ imageUrl, caption, fetchImpl = fetch }) {
  if (unifiedConfigured()) throw new Error('Unified Login-publicatie is nog niet vrijgegeven.');
  if (process.env.SOCIAL_LIVE_PUBLISH !== '1') {
    throw new Error('Live Instagram-publicatie staat uit.');
  }
  const credentials = instagramCredentials();
  if (!credentials) throw new Error('Instagram is nog niet gekoppeld.');
  if (!/^https:\/\//.test(String(imageUrl || ''))) {
    throw new Error('Instagram vereist een openbare https-afbeelding.');
  }
  const createUrl = new URL(`${INSTAGRAM_GRAPH_HOST}/${INSTAGRAM_GRAPH_VERSION}/${credentials.userId}/media`);
  const created = await fetchImpl(createUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      image_url: imageUrl,
      caption,
      access_token: credentials.accessToken,
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  const createdPayload = await readJsonResponse(created);
  if (!created.ok || !createdPayload.id) {
    throw new Error(createdPayload.error?.message || 'Instagram-container maken mislukt.');
  }
  const publishUrl = new URL(`${INSTAGRAM_GRAPH_HOST}/${INSTAGRAM_GRAPH_VERSION}/${credentials.userId}/media_publish`);
  const published = await fetchImpl(publishUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      creation_id: createdPayload.id,
      access_token: credentials.accessToken,
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  const publishedPayload = await readJsonResponse(published);
  if (!published.ok || !publishedPayload.id) {
    throw new Error(publishedPayload.error?.message || 'Instagram-publicatie mislukt.');
  }
  return {
    containerId: createdPayload.id,
    mediaId: publishedPayload.id,
    username: USERNAME,
  };
}
