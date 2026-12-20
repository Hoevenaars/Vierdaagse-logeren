import test from 'node:test';
import assert from 'node:assert/strict';
import { publicDemandStats, uniqueActiveWalkers, isLikelyTestSignup, formatDemandSentence } from '../src/lib/demand-stats.mjs';
import { scoreMatch, matchWalkersToProviders } from '../src/lib/matching.mjs';
import { dedupeProspects, parseProspectCsv, draftOutreach } from '../src/lib/acquisition.mjs';
import { rateLimit, resetRateLimit } from '../src/lib/signup-guard.mjs';
import demand from '../api/demand-stats.ts';
import signup from '../api/submit-signup.ts';

const now = Date.parse('2026-12-20T12:00:00Z');
const walker = (overrides = {}) => ({
  id: 'w1', kind: 'walker', name: 'Ada', email: 'ada@example.net', status: 'new',
  party_size: 2, accommodation_type: 'bb', town: '', created_at: '2026-12-10T12:00:00Z', ...overrides,
});

test('test rows, closed rows and duplicate emails are excluded from active demand', () => {
  const rows = [
    walker(),
    walker({ id: 'w2', email: 'ada@example.net', party_size: 4 }),
    walker({ id: 'w3', email: 'test@example.com', name: 'Test' }),
    walker({ id: 'w4', email: 'bob@example.net', status: 'closed' }),
    walker({ id: 'w5', email: 'cara@example.net', accommodation_type: 'hotel', party_size: 3 }),
  ];
  assert.equal(isLikelyTestSignup(rows[2]), true);
  assert.equal(uniqueActiveWalkers(rows, now).length, 2);
});

test('public stats stay hidden below the privacy threshold and never include personal data', () => {
  const small = publicDemandStats([walker(), walker({ id: 'w2', email: 'b@example.net' })], now);
  assert.equal(small.available, false);
  assert.equal(small.groups, null);
  const rows = [1, 2, 3, 4, 5].map(n => walker({ id: 'w' + n, email: `g${n}@example.net`, accommodation_type: n < 4 ? 'bb' : 'hotel' }));
  const stats = publicDemandStats(rows, now);
  assert.equal(stats.available, true);
  assert.equal(stats.groups, 5);
  assert.equal(stats.beds, 10);
  assert.deepEqual(stats.types.map(item => item.type), ['bb']);
  assert.equal(JSON.stringify(stats).includes('example.net'), false);
  assert.match(formatDemandSentence(stats, 'nl'), /5 groepen/);
});

test('matching keeps unknown availability as a potential match and rejects insufficient capacity', () => {
  const provider = { id: 'p1', town: 'Nijmegen', accommodation_type: 'bb', party_size: 3 };
  const potential = scoreMatch(walker({ town: 'Nijmegen' }), provider);
  assert.equal(potential.kind, 'potential');
  const tooSmall = scoreMatch(walker({ party_size: 6 }), provider);
  assert.equal(tooSmall.kind, 'none');
  const confirmed = scoreMatch(walker({ town: 'Nijmegen' }), { ...provider, availability_status: 'available' });
  assert.equal(confirmed.kind, 'confirmed');
  const matches = matchWalkersToProviders([walker()], [provider, { id: 'p2', accommodation_type: 'camping', party_size: 2 }]);
  assert.equal(matches.length, 1);
});

test('prospects dedupe, csv import and drafts never send', () => {
  const unique = dedupeProspects([
    { company_name: 'Hotel A', website: 'https://a.example', town: 'Nijmegen' },
    { company_name: 'Hotel A copy', website: 'https://a.example/', town: 'Nijmegen' },
  ]);
  assert.equal(unique.length, 1);
  const csv = parseProspectCsv('company_name,website,town,accommodation_type\nHotel B,https://b.example,Lent,hotel');
  assert.equal(csv[0].company_name, 'Hotel B');
  const draft = draftOutreach({ company_name: 'Hotel B', town: 'Lent' }, { available: true, groups: 7, beds: 14 });
  assert.equal(draft.send, false);
  assert.match(draft.body, /7 groepen/);
});

test('rate limiting blocks a burst from the same key', () => {
  resetRateLimit();
  for (let i = 0; i < 8; i++) assert.equal(rateLimit('ip-1', 8, 1000, 1000 + i), true);
  assert.equal(rateLimit('ip-1', 8, 1000, 1010), false);
});

test('public demand endpoint returns a fallback without database credentials', async () => {
  const previous = { url: process.env.VIERDAAGSE_DB_URL, key: process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY, admin: process.env.VIERDAAGSE_ADMIN_DB_KEY };
  delete process.env.VIERDAAGSE_DB_URL;
  delete process.env.VIERDAAGSE_ADMIN_DB_KEY;
  const response = await demand(new Request('https://www.vierdaagselogeren.nl/api/demand-stats?locale=nl'));
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.available, false);
  assert.equal(body.fallback, true);
  if (previous.url) process.env.VIERDAAGSE_DB_URL = previous.url; else delete process.env.VIERDAAGSE_DB_URL;
  if (previous.key) process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = previous.key; else delete process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  if (previous.admin) process.env.VIERDAAGSE_ADMIN_DB_KEY = previous.admin; else delete process.env.VIERDAAGSE_ADMIN_DB_KEY;
});

test('provider signup still accepts the short form', async () => {
  process.env.VIERDAAGSE_DB_URL = 'https://database.example.invalid';
  process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = 'pk_test';
  process.env.VIERDAAGSE_DB_WRITE_KEY = 'write_test';
  delete process.env.VIERDAAGSE_ADMIN_DB_KEY;
  const previous = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 201 });
  try {
    const response = await signup(new Request('https://www.vierdaagselogeren.nl/api/submit-signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://www.vierdaagselogeren.nl' },
      body: JSON.stringify({
        kind: 'provider', locale: 'nl', name: 'Ada', accommodation_name: 'Testhuis',
        email: 'ada@example.net', town: 'Nijmegen', accommodation_type: 'holiday_home', privacy: '1',
      }),
    }));
    assert.equal(response.status, 200);
  } finally {
    globalThis.fetch = previous;
  }
});
