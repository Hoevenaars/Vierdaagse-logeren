import { publicDemandStats, formatDemandSentence, STATS_CACHE_SECONDS } from '../src/lib/demand-stats.mjs';

export const config = { runtime: 'edge' };

const json = (body: object, status = 200, cache = false) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': cache ? `public, max-age=${STATS_CACHE_SECONDS}` : 'no-store',
  },
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const locale = new URL(req.url).searchParams.get('locale') || 'nl';
  const url = process.env.VIERDAAGSE_DB_URL;
  const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  const admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if (!url || !key || !admin) {
    return json({ available: false, fallback: true, sentence: null }, 200, true);
  }
  try {
    const endpoint = new URL(url.replace(/\/$/, '') + '/rest/v1/vierdaagse_aanmeldingen');
    endpoint.searchParams.set('select', 'kind,email,name,town,message,status,party_size,accommodation_type,created_at,consented_at');
    endpoint.searchParams.set('kind', 'eq.walker');
    endpoint.searchParams.set('order', 'created_at.desc');
    endpoint.searchParams.set('limit', '1000');
    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        'x-vierdaagse-admin-key': admin,
        ...(key.startsWith('eyJ') ? { Authorization: 'Bearer ' + key } : {}),
      },
    });
    if (!response.ok) return json({ available: false, fallback: true, sentence: null }, 200, true);
    const rows = await response.json();
    const stats = publicDemandStats(Array.isArray(rows) ? rows : []);
    return json({
      ...stats,
      sentence: stats.available ? formatDemandSentence(stats, locale) : null,
    }, 200, true);
  } catch {
    return json({ available: false, fallback: true, sentence: null }, 200, true);
  }
}
