/** Persist studio state and media in the existing Vierdaagse database on Vercel. */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mediaRoot } from './storage.mjs';
import { isPrivateBankObjectName, privateBankObjectName, verifyPrivateBankBytes } from './private-bank.mjs';
import { loadBrandConfig, mediaTable, studioTable } from './brand-config.mjs';

function currentStorePath() {
  if (process.env.SOCIAL_STORE_PATH) return process.env.SOCIAL_STORE_PATH;
  if (process.env.VERCEL) return '/tmp/vl-social-studio.json';
  return fileURLToPath(new URL('../../../.data/social-studio.json', import.meta.url));
}

const STATE_ID = 'default';

export function remoteStoreEnabled() {
  const storage = loadBrandConfig().storage;
  return Boolean(
    !process.env.NODE_TEST_CONTEXT
    && process.env.VERCEL
    && process.env[storage.dbUrlEnv]
    && process.env[storage.dbPublishableKeyEnv]
    && process.env[storage.dbAdminKeyEnv]
    && process.env.SOCIAL_STORAGE !== 'file',
  );
}

function dbHeaders(extra = {}) {
  const storage = loadBrandConfig().storage;
  const key = process.env[storage.dbPublishableKeyEnv];
  return {
    apikey: key,
    'x-vierdaagse-admin-key': process.env[storage.dbAdminKeyEnv],
    ...(String(key || '').startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
    ...extra,
  };
}

function restUrl(table, query = '') {
  const storage = loadBrandConfig().storage;
  return `${String(process.env[storage.dbUrlEnv]).replace(/\/$/, '')}/rest/v1/${table}${query}`;
}

export async function rest(table, { method = 'GET', query = '', body, prefer } = {}) {
  const response = await fetch(restUrl(table, query), {
    method,
    headers: dbHeaders({
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    }),
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Studio-opslag gaf ${response.status}.`);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function localMediaFiles() {
  const root = mediaRoot();
  const files = [];
  for (const kind of ['originals', 'renders']) {
    const dir = join(root, kind);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      // Private bank objects are immutable and already stored; never re-upsert cached originals.
      if (kind === 'originals' && isPrivateBankObjectName(name)) continue;
      files.push({
        id: `${kind}/${name}`,
        kind,
        name,
        path: join(dir, name),
      });
    }
  }
  return files;
}

function mimeFor(name) {
  const ext = extname(name).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return 'application/octet-stream';
}

export async function hydrateRemoteStore({stateOnly=false}={}) {
  if (!remoteStoreEnabled()) return false;
  const rows = await rest(studioTable(), {
    query: `?id=eq.${STATE_ID}&select=state`,
  });
  if (Array.isArray(rows) && rows[0]?.state) {
    const path = currentStorePath();
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(rows[0].state));
  }
  if (stateOnly) return true;
  const media = await rest(mediaTable(), {
    query: '?select=id,kind,name,mime,payload&or=(id.like.originals/*,id.like.renders/*)&id=not.like.originals/bank-*',
  });
  if (!Array.isArray(media)) return true;
  for (const row of media) {
    if (!row?.kind || !row?.name || !row?.payload || row.id !== row.kind + '/' + row.name) continue;
    const dir = join(mediaRoot(), row.kind);
    mkdirSync(dir, { recursive: true });
    const path = join(dir, basename(row.name));
    writeFileSync(path, Buffer.from(row.payload, 'base64'));
  }
  return true;
}

/** Validate and fetch one immutable private bank object; no full bank hydration. */
export async function hydratePrivateBankPhoto(photo, {
  request = rest, root = mediaRoot(), enabled = remoteStoreEnabled()
} = {}) {
  const name = privateBankObjectName(photo);
  if (!name) return false;
  const target = join(root, 'originals', name);
  if (photo.originalPath !== target) throw new Error('Ongeldig pad voor privébeeld.');
  if (existsSync(target)) {
    try { verifyPrivateBankBytes(photo, readFileSync(target)); return true; } catch { /* re-fetch corrupt cache */ }
  }
  if (!enabled) throw new Error('Privébeeld ontbreekt in lokale opslag.');
  const id = 'originals/' + name;
  const query = '?' + new URLSearchParams({ id:'eq.'+id, select:'id,name,mime,payload' });
  const rows = await request(mediaTable(), { query });
  const row = rows?.[0];
  if (!row || row.id !== id || row.name !== name || row.mime !== 'image/webp' || typeof row.payload !== 'string') {
    throw new Error('Duurzaam privébeeld ontbreekt.');
  }
  const bytes = verifyPrivateBankBytes(photo, Buffer.from(row.payload, 'base64'));
  mkdirSync(dirname(target), { recursive:true });
  writeFileSync(target, bytes);
  return true;
}

export async function persistRemoteStore(state,{stateOnly=false}={}) {
  if (!remoteStoreEnabled()) return false;
  await rest(studioTable(), {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      id: STATE_ID,
      state,
      updated_at: new Date().toISOString(),
    },
  });
  if (stateOnly) return true;
  for (const file of localMediaFiles()) {
    await rest(mediaTable(), {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: {
        id: file.id,
        kind: file.kind,
        name: file.name,
        mime: mimeFor(file.name),
        payload: readFileSync(file.path).toString('base64'),
        updated_at: new Date().toISOString(),
      },
    });
  }
  return true;
}
