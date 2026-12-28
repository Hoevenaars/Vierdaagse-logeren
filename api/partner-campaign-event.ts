import { PLACEMENTS } from '../src/lib/partner-campaigns.mjs';
import { recordCampaignHit } from '../src/lib/partner-campaign-store.mjs';
import { clientKey, rateLimit } from '../src/lib/signup-guard.mjs';

export const config = { runtime: 'edge' };

const json = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return json({ error: 'Invalid origin' }, 403);
  if (!rateLimit('campaign:' + clientKey(req), 40, 10 * 60 * 1000)) return json({ success: false, error: 'Too many requests' }, 429);
  try {
    const body = await req.json();
    const id = typeof body?.id === 'string' ? body.id : '';
    const placement = typeof body?.placement === 'string' ? body.placement : '';
    const kind = body?.event === 'click' ? 'click' : body?.event === 'impression' ? 'impression' : '';
    if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(id) || !PLACEMENTS.includes(placement) || !kind) {
      return json({ error: 'Ongeldige telling.' }, 400);
    }
    const recorded = await recordCampaignHit(id, placement, kind);
    if (!recorded) return json({ success: false }, 502);
    return json({ success: true });
  } catch {
    return json({ success: false }, 502);
  }
}
