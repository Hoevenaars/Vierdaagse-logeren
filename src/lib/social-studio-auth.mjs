import { ORIGIN, ready, validSession } from './admin-auth.mjs';

export function isLocalStudioHost(host) {
  return host === '127.0.0.1:4177' || host === 'localhost:4177';
}

export function studioAuthorized(req) {
  const host = String(req.headers.host || '');
  if (process.env.SOCIAL_STUDIO_LOCAL === '1' && isLocalStudioHost(host)) return true;
  return host === new URL(ORIGIN).host && ready() && validSession(req);
}

export function studioActor(req) {
  return studioAuthorized(req) ? 'owner' : null;
}

export function mcpAuthorized(req) {
  const header = String(req.headers.authorization || '');
  const token = process.env.SOCIAL_MCP_TOKEN || '';
  if (token.length >= 24 && header === `Bearer ${token}`) return true;
  return studioAuthorized(req);
}

export function cronAuthorized(req) {
  const secret = process.env.CRON_SECRET || '';
  const header = String(req.headers.authorization || '');
  if (secret.length >= 16 && header === `Bearer ${secret}`) return true;
  return studioAuthorized(req);
}
