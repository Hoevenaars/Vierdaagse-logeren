import { unifiedConfigured } from '../packages/social-engine/src/instagram-unified.mjs';
import {
  exchangeInstagramCode,
  instagramRedirectUri,
  verifyInstagramOAuthState,
} from '../packages/social-engine/src/instagram.mjs';
import { studioAuthorized } from '../src/lib/social-studio-auth.mjs';

function noStore(res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function studioRedirect(ok: boolean, reason = '') {
  const params = new URLSearchParams({ instagram: ok ? 'gekoppeld' : 'mislukt' });
  if (reason) params.set('reden', reason.slice(0, 180));
  return `/studio/?${params.toString()}`;
}

export default async function handler(req: any, res: any) {
  noStore(res);
  if (!studioAuthorized(req)) return res.status(401).json({ error: 'Studio is niet beschikbaar.' });
  if (req.method !== 'GET') return res.status(405).end();
  if (unifiedConfigured()) return res.status(409).json({ error: 'Unified Login gebruikt de vooraf geautoriseerde Meta-koppeling.' });
  const query = req.query || {};
  if (query.error) {
    res.statusCode = 302;
    res.setHeader('Location', studioRedirect(false, String(query.error_description || query.error)));
    return res.end();
  }
  if (!verifyInstagramOAuthState(query.state) || typeof query.code !== 'string' || !query.code) {
    res.statusCode = 302;
    res.setHeader('Location', studioRedirect(false, 'Ongeldige Instagram-terugkeer.'));
    return res.end();
  }
  try {
    await exchangeInstagramCode({
      code: query.code,
      redirectUri: instagramRedirectUri(req.headers.host),
    });
    res.statusCode = 302;
    res.setHeader('Location', studioRedirect(true));
    return res.end();
  } catch (error) {
    res.statusCode = 302;
    res.setHeader('Location', studioRedirect(false, error instanceof Error ? error.message : 'Koppelen mislukt.'));
    return res.end();
  }
}
