import test from 'node:test';
import assert from 'node:assert/strict';
import track from '../api/track.ts';
import { conversionReport, recordTrackEvent } from '../src/lib/track-store.mjs';
import { resetRateLimit } from '../src/lib/signup-guard.mjs';

process.env.VIERDAAGSE_DB_URL = 'https://database.example.invalid';
process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = 'pk_test';
process.env.VIERDAAGSE_DB_WRITE_KEY = 'write_test';

test('track endpoint stores a landing without personal data', async () => {
  resetRateLimit();
  const posted = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    posted.push({ url: String(input), body: JSON.parse(String(init?.body || '{}')) });
    return new Response(null, { status: 201 });
  };
  try {
    const response = await track(new Request('https://www.vierdaagselogeren.nl/api/track', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://www.vierdaagselogeren.nl', 'user-agent': 'Mozilla/5.0' },
      body: JSON.stringify({
        event: 'landing',
        path: '/',
        attribution: { entry_path: '/', utm_source: 'club_x', utm_medium: 'referral', utm_campaign: 'vierdaagse_2027' },
      }),
    }));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.success, true);
    assert.equal(body.stored, true);
    assert.equal(posted[0].url, 'https://database.example.invalid/rest/v1/vierdaagse_track_events');
    assert.equal(posted[0].body.event, 'landing');
    assert.equal(posted[0].body.attribution.utm_source, 'club_x');
    assert.equal(JSON.stringify(posted[0].body).includes('@'), false);
  } finally {
    globalThis.fetch = previous;
  }
});

test('conversion report uses landings, not unique people', () => {
  const report = conversionReport([
    { event: 'landing', attribution: { utm_source: 'club_x', utm_medium: 'referral', utm_campaign: 'vierdaagse_2027', entry_path: '/' } },
    { event: 'landing', attribution: { utm_source: 'club_x', utm_medium: 'referral', utm_campaign: 'vierdaagse_2027', entry_path: '/' } },
    { event: 'form_started' },
    { event: 'signup_completed', attribution: { utm_source: 'club_x', utm_medium: 'referral', utm_campaign: 'vierdaagse_2027', entry_path: '/' } },
  ], [{ kind: 'walker', attribution: { utm_source: 'club_x', entry_path: '/' } }]);
  assert.equal(report.counts.landing, 2);
  assert.equal(report.conversionPct, '50,0%');
  assert.equal(report.first[0].source, 'club_x');
});

test('missing event table does not invent a stored success path for the helper', async () => {
  const previous = globalThis.fetch;
  globalThis.fetch = async () => new Response('relation vierdaagse_track_events does not exist', { status: 404 });
  try {
    const result = await recordTrackEvent({ event: 'page_view', path: '/' });
    assert.equal(result.stored, false);
    assert.equal(result.reason, 'schema_missing');
  } finally {
    globalThis.fetch = previous;
  }
});
