import { publishDue } from '../packages/social-engine/src/engine.mjs';
import { updateState } from '../packages/social-engine/src/store.mjs';
import { cronAuthorized } from '../src/lib/social-studio-auth.mjs';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!cronAuthorized(req)) return res.status(401).json({ error: 'Cron is niet beschikbaar.' });
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  try {
    const results = updateState((state) => publishDue(state, new Date(), 'cron'));
    return res.status(200).json({ mode: 'simulated', live: false, results });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Cronfout' });
  }
}
