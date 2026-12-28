import { publicFormGate } from '../src/lib/public-form-limit.mjs';
// Vercel serverless function — verwerkt algemene contactvragen (niet voor
// locatie-aanmeldingen, zie submit-location.ts daarvoor).
// Vereist dezelfde environment variables: RESEND_API_KEY en OWNER_EMAIL.
// Een kopie gaat ook naar contact@kopvast.nl.
import { notificationRecipients, renderNotification } from '../src/lib/form-mail.mjs';


function isValidEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  // Practical validation: one @, domain with a dot, no spaces.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export const config = {
  runtime: 'edge',
};

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  try {
    const body = await request.json();
    const { naam, email, telefoon, bericht, website_hp, privacy } = body;

    if (website_hp) {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!naam || !email || !bericht) {
      return new Response(
        JSON.stringify({ error: 'Vul naam, e-mailadres en bericht in.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!isValidEmail(email)) {
      return new Response(
        JSON.stringify({ error: 'Vul een geldig e-mailadres in.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (privacy !== '1' && privacy !== true && privacy !== 'true') {
      return new Response(
        JSON.stringify({ error: 'Bevestig dat je akkoord gaat met de privacyverklaring.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const gate = await publicFormGate(request,'contact');
    if (gate) return gate;

    const apiKey = process.env.RESEND_API_KEY;
    const ownerEmail = process.env.OWNER_EMAIL;

    if (!apiKey || !ownerEmail) {
      console.error('RESEND_API_KEY of OWNER_EMAIL ontbreekt in environment variables');
      return new Response(
        JSON.stringify({ error: 'Contactformulier is momenteel niet beschikbaar. Probeer het later opnieuw.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Vierdaagse Logeren <contact@vierdaagselogeren.nl>',
        ...notificationRecipients(ownerEmail),
        reply_to: email,
        subject: `Contactformulier: bericht van ${naam}`,
        ...renderNotification({
          title: `Bericht van ${naam}`,
          intro: 'Nieuw bericht via het contactformulier op vierdaagselogeren.nl.',
          fields: [
            { label: 'Naam', value: naam },
            { label: 'E-mail', value: email },
            { label: 'Telefoon', value: telefoon },
            { label: 'Bericht', value: bericht },
          ],
          replyTo: email,
        }),
      }),
    });

    if (!emailResponse.ok) {
      const errText = await emailResponse.text();
      console.error('Resend API fout:', errText);
      return new Response(
        JSON.stringify({ error: 'Versturen mislukt. Probeer het later opnieuw.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Onverwachte fout bij verwerken contactbericht:', error);
    return new Response(
      JSON.stringify({ error: 'Er ging iets mis. Probeer het later opnieuw.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
