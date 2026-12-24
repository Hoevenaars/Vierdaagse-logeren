import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emptyState } from './engine.mjs';
import { withRemoteStudioLock } from './publish-db.mjs';
import { hydrateRemoteStore, persistRemoteStore } from './remote-store.mjs';

export async function ensureStudioStore(options = {}) {
  await hydrateRemoteStore(options);
}

export function storePath() {
  if (process.env.SOCIAL_STORE_PATH) return process.env.SOCIAL_STORE_PATH;
  if (process.env.VERCEL) return '/tmp/vl-social-studio.json';
  return fileURLToPath(new URL('../../../.data/social-studio.json', import.meta.url));
}

export function readState(path = storePath()) {
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'));
    return {
      ...emptyState(),
      ...parsed,
      ideas: Array.isArray(parsed.ideas) ? parsed.ideas : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts : [],
      publishLog: Array.isArray(parsed.publishLog) ? parsed.publishLog : [],
      batches: Array.isArray(parsed.batches) ? parsed.batches : [],
      media: Array.isArray(parsed.media) ? parsed.media : [],
      texts: Array.isArray(parsed.texts) ? parsed.texts : [],
      approvalLog: Array.isArray(parsed.approvalLog) ? parsed.approvalLog : [],
      costLog: Array.isArray(parsed.costLog) ? parsed.costLog : [],
      contentLibrary: Array.isArray(parsed.contentLibrary) ? parsed.contentLibrary : [],
      sourceUsage: Array.isArray(parsed.sourceUsage) ? parsed.sourceUsage : [],
      contentSyncedAt: parsed.contentSyncedAt || null,
    };
  } catch (error) {
    if (error && error.code === 'ENOENT') return emptyState();
    throw error;
  }
}

export function writeState(state, path = storePath()) {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(state, null, 2));
  renameSync(temp, path);
  return state;
}

export async function updateState(mutator, path = storePath(), {stateOnly=false, persistStateOnly=stateOnly}={}) {
  return withRemoteStudioLock(async () => {
    await hydrateRemoteStore({stateOnly});
    const state = readState(path);
    const result = await mutator(state);
    writeState(state, path);
    await persistRemoteStore(state,{stateOnly:persistStateOnly});
    return result;
  });
}
