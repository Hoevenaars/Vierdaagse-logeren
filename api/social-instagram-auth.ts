import { unifiedConfigured } from '../packages/social-engine/src/instagram-unified.mjs';
import {
  instagramAuthorizeUrl,
  instagramRedirectUri,
  issueInstagramOAuthState,
} from '../packages/social-engine/src/instagram.mjs';
import { studioAuthorized } from '../src/lib/social-studio-auth.mjs';

function noStore(res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

export default async function handler(req: any, res: any) {
  noStore(res);
  if (!studioAuthorized(req)) return res.status(401).json({ error: 'Studio is niet beschikbaar.' });
  if (req.method !== 'GET') return res.status(405).end();
  if (unifiedConfigured()) return res.status(409).json({ error: 'Unified Login gebruikt de vooraf geautoriseerde Meta-koppeling.' });
  try {
    const redirectUri = instagramRedirectUri(req.headers.host);
    const location = instagramAuthorizeUrl({
      redirectUri,
      state: issueInstagramOAuthState(),
    });
    res.statusCode = 302;
    res.setHeader('Location', location);
    return res.end();
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Instagram-koppeling starten mislukt.' });
  }
}
