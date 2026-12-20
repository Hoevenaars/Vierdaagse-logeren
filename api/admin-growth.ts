import prospects from '../src/data/prospects-seed.json';
import { ORIGIN, noStore, sameOrigin, validSession, ready } from '../src/lib/admin-auth.mjs';
import { uniqueActiveWalkers, publicDemandStats, isLikelyTestSignup } from '../src/lib/demand-stats.mjs';
import { matchWalkersToProviders } from '../src/lib/matching.mjs';
import { dedupeProspects, draftOutreach } from '../src/lib/acquisition.mjs';

const columns = 'id,kind,name,email,accommodation_type,party_size,town,message,locale,status,consented_at,created_at';

export default async function handler(req: any, res: any) {
  noStore(res);
  res.setHeader('Vary', 'Cookie');
  if (req.headers.host !== new URL(ORIGIN).host || !ready()) return res.status(503).json({ error: 'Beheer is niet beschikbaar.' });
  if (!validSession(req)) return res.status(401).json({ error: 'Log in om aanbiedersgroei te bekijken.' });
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).end();
  if (req.method === 'POST' && !sameOrigin(req)) return res.status(403).json({ error: 'Ongeldige aanvraag.' });

  const base = process.env.VIERDAAGSE_DB_URL;
  const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  const admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if (!base || !key || !admin) return res.status(503).json({ error: 'Database is niet beschikbaar.' });

  try {
    const url = new URL(base.replace(/\/$/, '') + '/rest/v1/vierdaagse_aanmeldingen');
    url.searchParams.set('select', columns);
    url.searchParams.set('order', 'created_at.desc');
    url.searchParams.set('limit', '1000');
    const response = await fetch(url, {
      headers: { apikey: key, 'x-vierdaagse-admin-key': admin, ...(key.startsWith('eyJ') ? { Authorization: 'Bearer ' + key } : {}) },
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return res.status(502).json({ error: 'Groeigegevens konden niet worden geladen.' });
    const rows = await response.json();
    if (!Array.isArray(rows)) return res.status(502).json({ error: 'Ongeldig databaseantwoord.' });

    const walkers = uniqueActiveWalkers(rows);
    const providers = rows.filter((row: any) => row.kind === 'provider' && !isLikelyTestSignup(row) && row.status !== 'closed');
    const matches = matchWalkersToProviders(walkers, providers);
    const stats = publicDemandStats(rows);
    const beds = walkers.reduce((sum: number, row: any) => sum + (Number.isInteger(row.party_size) ? row.party_size : 0), 0);
    const capacity = providers.reduce((sum: number, row: any) => sum + (Number.isInteger(row.party_size) ? row.party_size : 0), 0);
    const seed = dedupeProspects(prospects);

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      const prospect = seed.find((item: any) => item.company_name === body.company_name);
      if (!prospect) return res.status(400).json({ error: 'Prospect niet gevonden.' });
      return res.status(200).json({ draft: draftOutreach(prospect, stats), sent: false });
    }

    return res.status(200).json({
      summary: {
        activeRequests: walkers.length,
        requestedBeds: beds,
        registeredProviders: providers.length,
        activatedProviders: providers.filter((row: any) => row.status === 'reviewed').length,
        availableBeds: capacity,
        potentialMatches: matches.filter(match => match.kind === 'potential').length,
        confirmedMatches: matches.filter(match => match.kind === 'confirmed').length,
        unmatchedRequests: walkers.filter((walker: any) => !matches.some(match => match.walkerId === walker.id)).length,
        prospects: seed.length,
      },
      publicStats: stats,
      matches: matches.slice(0, 50).map(match => ({
        walkerId: match.walkerId,
        providerId: match.providerId,
        score: match.score,
        kind: match.kind,
      })),
      prospects: seed,
    });
  } catch {
    return res.status(502).json({ error: 'Verbinding met de database mislukt.' });
  }
}
