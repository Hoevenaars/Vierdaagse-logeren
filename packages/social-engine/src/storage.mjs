/** Swappable storage. Local disk for development. Supabase is prepared, not created. */

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { storePath } from './store.mjs';

export function mediaRoot() {
  return process.env.SOCIAL_MEDIA_ROOT || join(dirname(storePath()), 'social-media');
}

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function localStorageAdapter() {
  return {
    kind: 'local',
    writeOriginal(hash, ext, buffer) {
      const dir = join(mediaRoot(), 'originals');
      mkdirSync(dir, { recursive: true });
      const path = join(dir, `${hash}.${ext}`);
      if (!existsSync(path)) writeFileSync(path, buffer);
      return path;
    },
    writeRender(name, buffer) {
      const dir = join(mediaRoot(), 'renders');
      mkdirSync(dir, { recursive: true });
      const path = join(dir, name);
      writeFileSync(path, buffer);
      return path;
    },
    read(path) {
      return readFileSync(path);
    },
  };
}

export function supabaseStorageAdapter() {
  return {
    kind: 'supabase',
    writeOriginal() {
      throw new Error('Supabase Storage is voorbereid maar niet gekoppeld. Geen nieuw project zonder toestemming.');
    },
    writeRender() {
      throw new Error('Supabase Storage is voorbereid maar niet gekoppeld. Geen nieuw project zonder toestemming.');
    },
    read() {
      throw new Error('Supabase Storage is voorbereid maar niet gekoppeld.');
    },
  };
}

export function getStorage() {
  if (process.env.SOCIAL_STORAGE === 'supabase') return supabaseStorageAdapter();
  return localStorageAdapter();
}
