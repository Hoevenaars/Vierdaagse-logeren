import test from 'node:test';
import assert from 'node:assert/strict';
import { FORM_COPY_EMAIL, notificationRecipients, renderNotification } from '../src/lib/form-mail.mjs';
import contact from '../api/submit-contact.ts';
import lead from '../api/submit-lead.ts';
import alert from '../api/submit-alert.ts';
import location from '../api/submit-location.ts';
import signup from '../api/submit-signup.ts';

process.env.RESEND_API_KEY = 're_test_local';
process.env.OWNER_EMAIL = 'contact@vierdaagselogeren.nl';
process.env.VIERDAAGSE_DB_URL = 'https://database.example.invalid';
process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = 'pk_test';
process.env.VIERDAAGSE_DB_WRITE_KEY = 'write_test';

const origin = 'https://www.vierdaagselogeren.nl';

function post(path: string, body: object) {
  return new Request(origin + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify(body),
  });
}

async function capture(run: () => Promise<Response>) {
  const sent: Array<{ to?: string[]; html?: string; text?: string; subject?: string; reply_to?: string }> = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url === 'https://api.resend.com/emails') {
      sent.push(JSON.parse(String(init?.body)));
      return new Response(JSON.stringify({ id: 'email_test' }), { status: 200 });
    }
    if (url.startsWith('https://database.example.invalid/')) {
      return new Response(null, { status: 201 });
    }
    throw new Error('Unexpected fetch ' + url);
  };
  try {
    const response = await run();
    return { response, sent };
  } finally {
    globalThis.fetch = previous;
  }
}

test('notification keeps the owner and adds the Kopvast inbox once', () => {
  assert.deepEqual(notificationRecipients('contact@vierdaagselogeren.nl'), {
    to: ['contact@vierdaagselogeren.nl', FORM_COPY_EMAIL],
  });
  assert.deepEqual(notificationRecipients(' Contact@Kopvast.nl '), {
    to: ['Contact@Kopvast.nl'],
  });
});

test('notification mail uses the site colors and escapes form text', () => {
  const { html, text } = renderNotification({
    title: 'Bericht van <Ada>',
    intro: 'Nieuw bericht',
    fields: [{ label: 'Bericht', value: '<img src=x onerror=alert(1)>' }],
    replyTo: 'ada@example.com',
  });
  assert.match(html, /#0F6E56/);
  assert.match(html, /#F5EFE1/);
  assert.match(html, /\/brand\/logo-horizontal\.png/);
  assert.match(html, /lang="nl"/);
  assert.equal(html.includes('<img src=x'), false);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /Bericht van &lt;Ada&gt;/);
  assert.match(text, /Bericht: <img src=x onerror=alert\(1\)>/);
  assert.match(html, /mailto:ada@example.com/);
});

test('contact, lead, alert and location forms copy the submission', async () => {
  const cases: Array<[string, (request: Request) => Promise<Response>, Request]> = [
    ['contact', contact, post('/api/submit-contact', { naam: 'Ada', email: 'ada@example.com', bericht: 'Hallo', privacy: '1' })],
    ['lead', lead, post('/api/submit-lead', { email: 'ada@example.com', provider_id: 'camping-x', privacy: '1' })],
    ['alert', alert, post('/api/submit-alert', { email: 'ada@example.com', privacy: '1' })],
    ['location', location, post('/api/submit-location', { naam: 'Ada', plaats: 'Nijmegen', contact: 'ada@example.com', privacy: '1' })],
  ];
  for (const [name, handler, request] of cases) {
    const { response, sent } = await capture(() => handler(request));
    assert.equal(response.status, 200, name);
    assert.deepEqual(sent.map(mail => mail.to), [['contact@vierdaagselogeren.nl', FORM_COPY_EMAIL]], name);
    assert.match(sent[0].html || '', /#0F6E56/, name);
    assert.match(sent[0].text || '', /Ada|ada@example.com/, name);
  }
});

test('walker and provider signups notify the team and confirm to the sender', async () => {
  const walker = post('/api/submit-signup', {
    kind: 'walker', locale: 'nl', name: 'Ada', email: 'ada@example.com',
    accommodation_type: 'camping', party_size: 2, privacy: '1',
  });
  const provider = post('/api/submit-signup', {
    kind: 'provider', locale: 'en', name: 'Ada', email: 'ada@example.com',
    accommodation_type: 'hotel', town: 'Nijmegen', privacy: '1',
  });
  const walkerMail = await capture(() => signup(walker));
  const providerMail = await capture(() => signup(provider));
  assert.equal(walkerMail.response.status, 200);
  assert.equal(providerMail.response.status, 200);
  for (const sent of [walkerMail.sent, providerMail.sent]) {
    assert.deepEqual(sent[0].to, ['contact@vierdaagselogeren.nl', FORM_COPY_EMAIL]);
    assert.deepEqual(sent[1].to, ['ada@example.com']);
    assert.equal(sent[1].reply_to, 'contact@vierdaagselogeren.nl');
    assert.match(sent[1].html || '', /\/brand\/logo-horizontal\.png/);
  }
  assert.match(walkerMail.sent[1].subject || '', /zoekvraag/);
  assert.match(walkerMail.sent[1].html || '', /geen reservering/);
  assert.match(providerMail.sent[1].subject || '', /offer/);
  assert.match(providerMail.sent[1].html || '', /lang="en"/);
  assert.match(providerMail.sent[1].html || '', /not on the site yet/);
  assert.doesNotMatch(walkerMail.sent[1].html || '', /not on the site yet/);
  assert.doesNotMatch(providerMail.sent[1].html || '', /geen reservering/);
});

test('honeypot and invalid contact forms do not send mail', async () => {
  const honeypot = await capture(() => contact(post('/api/submit-contact', {
    naam: 'Bot', email: 'bot@example.com', bericht: 'spam', privacy: '1', website_hp: 'filled',
  })));
  assert.equal(honeypot.response.status, 200);
  assert.equal(honeypot.sent.length, 0);

  const invalid = await capture(() => contact(post('/api/submit-contact', { naam: 'Ada' })));
  assert.equal(invalid.response.status, 400);
  assert.equal(invalid.sent.length, 0);
});
