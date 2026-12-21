import { handleMcp } from '../packages/social-engine/src/mcp.mjs';
import { ensureStudioStore } from '../packages/social-engine/src/store.mjs';
import { mcpAuthorized } from '../src/lib/social-studio-auth.mjs';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!mcpAuthorized(req)) return res.status(401).json({ error: 'MCP is niet beschikbaar.' });
  if (req.method !== 'POST') return res.status(405).end();
  await ensureStudioStore();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  return res.status(200).json(await handleMcp(body));
}
