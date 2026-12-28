import { PLACEMENTS } from '../src/lib/partner-campaigns.mjs';
import { publicCampaigns } from '../src/lib/partner-campaign-store.mjs';

export const config = { runtime: 'edge' };

const json = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const placement = new URL(req.url).searchParams.get('placement') || '';
  if (!PLACEMENTS.includes(placement)) return json({ error: 'Ongeldige plaatsing.' }, 400);
  const result = await publicCampaigns(placement);
  return json({ source: result.source, campaigns: result.campaigns });
}
