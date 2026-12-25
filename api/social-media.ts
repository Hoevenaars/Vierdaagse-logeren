import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { IMAGE_BANK, IMAGE_BANK_DIR } from '../packages/social-engine/src/image-bank.mjs';
import { ensureStudioStore, readState } from '../packages/social-engine/src/store.mjs';
import { remoteStoreEnabled, rest } from '../packages/social-engine/src/remote-store.mjs';
import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';
import { mediaRoot } from '../packages/social-engine/src/storage.mjs';
import { mediaBytes } from '../packages/social-engine/src/media-object-store.mjs';
import { studioAuthorized } from '../src/lib/social-studio-auth.mjs';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!studioAuthorized(req)) return res.status(401).json({ error: 'Media is niet beschikbaar.' });
  if (req.method !== 'GET') return res.status(405).end();
  const kind = String(req.query?.kind || '');
  const id = basename(String(req.query?.id || ''));
  if (!id || id.includes('..')) return res.status(400).json({ error: 'Ongeldig bestand.' });
  try {
    if (kind === 'render') {
      const data = remoteStoreEnabled() ? await createPublishDb().getRender(id) : readFileSync(join(mediaRoot(), 'renders', id));
      res.setHeader('Content-Type', 'image/png');
      return res.status(200).end(data);
    }
    if (kind === 'bank') {
      const entry = IMAGE_BANK.find((row) => row.id === id);
      if (!entry) return res.status(404).json({ error: 'Bestand niet gevonden.' });
      const data = readFileSync(join(IMAGE_BANK_DIR, entry.file));
      res.setHeader('Content-Type', 'image/webp');
      return res.status(200).end(data);
    }
    await ensureStudioStore({stateOnly:true});
    const media = readState().media.find((row) => row.id === id);
    if (!media) return res.status(404).json({ error: 'Bestand niet gevonden.' });
    let data: Buffer;
    if (remoteStoreEnabled()) {
      const rows = await rest('vierdaagse_social_media', {query:'?'+new URLSearchParams({id:'eq.originals/'+basename(media.originalPath),select:'payload'})});
      if (!rows?.[0]?.payload) return res.status(404).json({error:'Bestand niet gevonden.'});
      data = await mediaBytes(rows[0].payload);
    } else data = readFileSync(media.originalPath);
    res.setHeader('Content-Type', media.mime);
    return res.status(200).end(data);
  } catch {
    return res.status(404).json({ error: 'Bestand niet gevonden.' });
  }
}
