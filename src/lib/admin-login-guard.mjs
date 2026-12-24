import { createHash } from 'node:crypto';

export const PROJECT_NAME = 'VierdaagseLogeren';
export const SECURITY_MAILBOX = 'nhoevenaars@gmail.com';
export const FAIL_LIMIT = 3;
export const FAIL_WINDOW_MS = 15 * 60 * 1000;
export const LOCK_MS = 60 * 60 * 1000;

const memory = {
  states: new Map(),
  audit: [],
};

export function resetMemoryLoginGuard() {
  memory.states.clear();
  memory.audit.length = 0;
}

export function memoryLoginAudit() {
  return memory.audit.slice();
}

export function clientAddress(req) {
  const headers = req?.headers || {};
  const real = normalizeIp(header(headers, 'x-real-ip'));
  if (real) return real;
  const forwarded = header(headers, 'x-vercel-forwarded-for') || header(headers, 'x-forwarded-for');
  for (const part of String(forwarded || '').split(',')) {
    const ip = normalizeIp(part);
    if (ip) return ip;
  }
  return 'onbekend';
}

export function ipHash(ip) {
  return createHash('sha256').update('ip\0' + String(ip || 'onbekend').trim().toLowerCase()).digest('hex');
}

export function formatAmsterdam(date) {
  return new Intl.DateTimeFormat('nl-NL', {
    timeZone: 'Europe/Amsterdam',
    dateStyle: 'full',
    timeStyle: 'long',
  }).format(date);
}

function header(headers, name) {
  const value = headers[name] ?? headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
}

function normalizeIp(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.length > 64) return '';
  if (!/^[0-9a-f:.]+$/.test(trimmed)) return '';
  return trimmed;
}

function memoryState(ip) {
  const key = ipHash(ip);
  if (!memory.states.has(key)) {
    memory.states.set(key, { failures: [], lockedUntil: 0, lockoutId: '' });
  }
  return memory.states.get(key);
}

function prune(state, now) {
  state.failures = state.failures.filter((at) => now - at < FAIL_WINDOW_MS);
  if (state.lockedUntil && state.lockedUntil <= now) {
    state.lockedUntil = 0;
    state.lockoutId = '';
    state.failures = [];
  }
}

export function inspectMemoryLock(ip, now = Date.now()) {
  const state = memoryState(ip);
  prune(state, now);
  return {
    locked: state.lockedUntil > now,
    lockedUntil: state.lockedUntil || 0,
    failures: state.failures.length,
  };
}

export function recordMemoryEvent(ip, event, now = Date.now()) {
  const state = memoryState(ip);
  prune(state, now);
  memory.audit.push({ at: now, ip, event });
  if (event === 'success' || event === 'logout') {
    if (event === 'success') {
      state.failures = [];
      state.lockedUntil = 0;
      state.lockoutId = '';
    }
    return { locked: false, lockedUntil: 0, failures: 0, lockoutStarted: false, lockoutId: '' };
  }
  if (state.lockedUntil > now) {
    return { locked: true, lockedUntil: state.lockedUntil, failures: state.failures.length, lockoutStarted: false, lockoutId: state.lockoutId };
  }
  if (event === 'fail') {
    state.failures.push(now);
    if (state.failures.length >= FAIL_LIMIT) {
      state.lockedUntil = now + LOCK_MS;
      state.lockoutId = ipHash(ip + ':' + now);
      memory.audit.push({ at: now, ip, event: 'lockout', lockedUntil: state.lockedUntil });
      return { locked: true, lockedUntil: state.lockedUntil, failures: state.failures.length, lockoutStarted: true, lockoutId: state.lockoutId };
    }
  }
  return { locked: false, lockedUntil: 0, failures: state.failures.length, lockoutStarted: false, lockoutId: '' };
}

function useMemoryStore() {
  return process.env.VIERDAAGSE_AUTH_STORE === 'memory'
    || process.env.VIERDAAGSE_DB_URL === 'https://database.example.invalid';
}

function dbConfig() {
  const base = process.env.VIERDAAGSE_DB_URL;
  const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  const admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if (!base || !key || !admin) return null;
  return { base: base.replace(/\/$/, ''), key, admin };
}

async function rpc(name, body) {
  const cfg = dbConfig();
  if (!cfg) throw new Error('Loginbewaking is niet beschikbaar.');
  const headers = {
    apikey: cfg.key,
    'Content-Type': 'application/json',
    'x-vierdaagse-admin-key': cfg.admin,
  };
  if (cfg.key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + cfg.key;
  const response = await fetch(cfg.base + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Loginbewaking is niet beschikbaar.');
  return response.json();
}

export async function inspectLoginLock(req, now = Date.now()) {
  const ip = clientAddress(req);
  if (useMemoryStore()) return { ip, ...inspectMemoryLock(ip, now) };
  const data = await rpc('vierdaagse_admin_login_inspect', { p_ip_hash: ipHash(ip) });
  return {
    ip,
    locked: Boolean(data?.locked),
    lockedUntil: data?.locked_until ? Date.parse(data.locked_until) : 0,
    failures: Number(data?.failures || 0),
  };
}

export async function recordLoginEvent(req, event, now = Date.now()) {
  const ip = clientAddress(req);
  if (useMemoryStore()) return { ip, ...recordMemoryEvent(ip, event, now) };
  const data = await rpc('vierdaagse_admin_login_event', {
    p_ip_hash: ipHash(ip),
    p_ip: ip,
    p_event: event,
  });
  return {
    ip,
    locked: Boolean(data?.locked),
    lockedUntil: data?.locked_until ? Date.parse(data.locked_until) : 0,
    failures: Number(data?.failures || 0),
    lockoutStarted: Boolean(data?.lockout_started),
    lockoutId: String(data?.lockout_id || ''),
  };
}

export async function sendLockoutMail({ ip, lockedUntil, now = Date.now() }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || process.env.VIERDAAGSE_AUTH_STORE === 'memory' || process.env.VIERDAAGSE_DB_URL === 'https://database.example.invalid') {
    return { skipped: true };
  }
  const started = new Date(now);
  const ends = new Date(lockedUntil);
  const subject = PROJECT_NAME + ': beheerlogin geblokkeerd';
  const text = [
    'Er is een blokkade gezet op de beheerlogin.',
    '',
    'Project: ' + PROJECT_NAME,
    'Datum en tijdstip: ' + formatAmsterdam(started),
    'IP-adres: ' + ip,
    'Einde blokkade: ' + formatAmsterdam(ends),
    '',
    'De blokkade geldt voor dit IP-adres. Andere adressen blijven bruikbaar.',
    'Herstel: wacht tot het einde van de blokkade, of verwijder de rij in vierdaagse_admin_login_state.',
  ].join('\n');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'vierdaagse-lockout-' + ipHash(ip + ':' + lockedUntil),
    },
    body: JSON.stringify({
      from: 'Vierdaagse Logeren <contact@vierdaagselogeren.nl>',
      to: [SECURITY_MAILBOX],
      subject,
      text,
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Beveiligingsmail is niet verzonden.');
  return { skipped: false };
}

export async function noteFailedLogin(req, now = Date.now()) {
  const result = await recordLoginEvent(req, 'fail', now);
  if (result.lockoutStarted) {
    try { await sendLockoutMail({ ip: result.ip, lockedUntil: result.lockedUntil, now }); }
    catch { /* Lockout blijft staan als de mail hapert. */ }
  }
  return result;
}
