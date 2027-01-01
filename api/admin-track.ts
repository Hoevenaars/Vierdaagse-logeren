import { ORIGIN, noStore, validSession, ready } from '../src/lib/admin-auth.mjs';
import { conversionReport, loadTrackEvents } from '../src/lib/track-store.mjs';

export default async function handler(req: any, res: any) {
  noStore(res);
  res.setHeader('Vary', 'Cookie');
  if (req.headers.host !== new URL(ORIGIN).host || !ready()) return res.status(503).json({ error: 'Beheer is niet beschikbaar.' });
  if (!validSession(req)) return res.status(401).json({ error: 'Log in om de meting te bekijken.' });
  if (req.method !== 'GET') return res.status(405).end();
  const base = process.env.VIERDAAGSE_DB_URL, key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY, admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if (!base || !key || !admin) return res.status(503).json({ error: 'Database is niet beschikbaar.' });
  try {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const events = await loadTrackEvents({ since });
    const url = new URL(base.replace(/\/$/, '') + '/rest/v1/vierdaagse_aanmeldingen');
    url.searchParams.set('select', 'kind,created_at,attribution,attribution_capture');
    url.searchParams.set('created_at', 'gte.' + since);
    url.searchParams.set('order', 'created_at.desc');
    url.searchParams.set('limit', '1000');
    const headers: Record<string, string> = { apikey: key, 'x-vierdaagse-admin-key': admin };
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(10000) });
    let signups: any[] = [];
    if (response.ok) {
      const rows = await response.json();
      if (Array.isArray(rows)) signups = rows;
    } else {
      const fallback = new URL(url);
      fallback.searchParams.set('select', 'kind,created_at,attribution');
      const retry = await fetch(fallback, { headers, redirect: 'error', signal: AbortSignal.timeout(10000) });
      if (retry.ok) {
        const rows = await retry.json();
        if (Array.isArray(rows)) signups = rows;
      }
    }
    return res.status(200).json({
      available: events.available,
      since,
      report: conversionReport(events.rows, signups),
    });
  } catch {
    return res.status(502).json({ error: 'Meting kon niet worden geladen.' });
  }
}
