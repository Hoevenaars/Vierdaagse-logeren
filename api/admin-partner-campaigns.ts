import { ORIGIN, noStore, sameOrigin, validSession, ready } from '../src/lib/admin-auth.mjs';
import { campaignStats, sanitizeCampaignInput } from '../src/lib/partner-campaigns.mjs';
import { listCampaigns, saveCampaign } from '../src/lib/partner-campaign-store.mjs';

export default async function handler(req: any, res: any) {
  noStore(res);
  res.setHeader('Vary', 'Cookie');
  if (req.headers.host !== new URL(ORIGIN).host || !ready()) return res.status(503).json({ error: 'Beheer is niet beschikbaar.' });
  if (!validSession(req)) return res.status(401).json({ error: 'Log in om partnercampagnes te bekijken.' });
  if (req.method !== 'GET' && req.method !== 'POST' && req.method !== 'PATCH') return res.status(405).end();
  if ((req.method === 'POST' || req.method === 'PATCH') && !sameOrigin(req)) return res.status(403).json({ error: 'Ongeldige aanvraag.' });

  try {
    if (req.method === 'GET') {
      const listed = await listCampaigns();
      return res.status(200).json({
        source: listed.source,
        rows: listed.rows.map((row: any) => ({ ...row, stats: campaignStats(row) })),
      });
    }
    if (!String(req.headers['content-type'] || '').includes('application/json')) return res.status(415).json({ error: 'Ongeldig verzoek.' });
    const parsed = sanitizeCampaignInput(req.body, { partial: req.method === 'PATCH' });
    if (!parsed?.id) return res.status(400).json({ error: 'Controleer campagnenaam, titel, CTA, link en plaatsing.' });
    const saved = await saveCampaign(parsed, { create: req.method === 'POST' });
    return res.status(200).json({ row: { ...saved, stats: campaignStats(saved) } });
  } catch {
    return res.status(502).json({ error: 'Partnercampagnes konden niet worden geladen of opgeslagen. Controleer of de migratie is uitgevoerd.' });
  }
}
