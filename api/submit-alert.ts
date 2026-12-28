import { publicFormGate } from '../src/lib/public-form-limit.mjs';
import { z } from 'zod';
import { notificationRecipients, renderNotification } from '../src/lib/form-mail.mjs';

export const config = { runtime: 'edge' };

const schema = z.object({
  email: z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  accommodation_type: z.string().max(40).optional(),
  party_size: z.coerce.number().int().min(1).max(12).optional(),
  preferred_region: z.string().max(80).optional(),
  website_hp: z.string().optional(),
  privacy: z.union([z.literal('1'), z.literal(true), z.literal('true')]),
});

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return json({ error: 'Vul een geldig e-mailadres in en bevestig de privacyverklaring.' }, 400);
    }
    if (parsed.data.website_hp) {
      return json({ success: true });
    }

    const gate = await publicFormGate(request,'alert');
    if (gate) return gate;

    const apiKey = process.env.RESEND_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;
    if (!apiKey || !ownerEmail) {
      return json({ error: 'Alert instellen is nu niet beschikbaar.' }, 500);
    }

    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Vierdaagse Logeren <contact@vierdaagselogeren.nl>',
        ...notificationRecipients(ownerEmail),
        reply_to: parsed.data.email,
        subject: 'Booking alert 2027',
        ...renderNotification({
          title: 'Booking alert 2027',
          intro: 'Iemand wil een seintje wanneer de Vierdaagsecampings voor 2027 openen.',
          fields: [
            { label: 'E-mail', value: parsed.data.email },
            { label: 'Verblijf', value: parsed.data.accommodation_type },
            { label: 'Personen', value: parsed.data.party_size },
            { label: 'Regio', value: parsed.data.preferred_region },
          ],
          note: 'Dit is geen nieuwsbrief. Alleen een seintje wanneer de campings openen.',
          replyTo: parsed.data.email,
        }),
      }),
    });

    if (!sent.ok) {
      return json({ error: 'Versturen mislukt. Probeer het later opnieuw.' }, 502);
    }
    return json({ success: true });
  } catch {
    return json({ error: 'Er ging iets mis.' }, 500);
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
