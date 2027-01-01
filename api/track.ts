import { z } from 'zod';
import { sanitizeAttribution } from '../src/lib/lead-attribution.mjs';
import { recordTrackEvent } from '../src/lib/track-store.mjs';
import { TRACK_EVENTS, isBotAgent } from '../src/lib/track-events.mjs';
import { clientKey, rateLimit } from '../src/lib/signup-guard.mjs';

export const config = { runtime: 'edge' };

const schema = z.object({
  event: z.enum(TRACK_EVENTS as [string, ...string[]]),
  provider: z.string().max(120).optional(),
  path: z.string().max(200).optional(),
  kind: z.enum(['walker', 'provider']).optional(),
  attribution: z.unknown().optional(),
});

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Invalid origin' }, 403);
  if (!rateLimit('track:' + clientKey(request), 80, 10 * 60 * 1000)) return json({ error: 'Too many requests' }, 429);

  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return json({ error: 'Ongeldige trackingdata.' }, 400);
    }
    if (isBotAgent(request.headers.get('user-agent'))) return json({ success: true, stored: false });
    const attribution = sanitizeAttribution(parsed.data.attribution);
    const stored = await recordTrackEvent({
      event: parsed.data.event,
      path: parsed.data.path,
      kind: parsed.data.kind,
      attribution,
    });
    console.info('track', { event: parsed.data.event, path: parsed.data.path, stored: stored.stored, reason: stored.reason || null });
    return json({ success: true, stored: stored.stored === true });
  } catch {
    return json({ error: 'Tracking mislukt.' }, 400);
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
