import { publishDue } from '../packages/social-engine/src/engine.mjs';
import { ensureStudioStore, updateState } from '../packages/social-engine/src/store.mjs';
import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';
import { remoteStoreEnabled } from '../packages/social-engine/src/remote-store.mjs';
import { settingsId,machineSettings } from '../packages/social-engine/src/machine-settings.mjs';
import { cronAuthorized } from '../src/lib/social-studio-auth.mjs';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!cronAuthorized(req)) return res.status(401).json({ error: 'Cron is niet beschikbaar.' });
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  try {
    if(remoteStoreEnabled()&&machineSettings(await createPublishDb().get(settingsId())).mode!=='off')return res.status(409).json({error:'Simulatie geblokkeerd zolang de machine actief is.'});
    await ensureStudioStore();
    const results = await updateState((state: any) => publishDue(state, new Date(), 'cron'));
    const live = process.env.SOCIAL_LIVE_PUBLISH === '1';
    return res.status(200).json({ mode: live ? 'live' : 'simulated', live, results });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Cronfout' });
  }
}
