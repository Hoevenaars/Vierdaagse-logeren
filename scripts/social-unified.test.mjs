import assert from 'node:assert/strict';
import test from 'node:test';
import { validateUnifiedInstagram } from '../packages/social-engine/src/instagram-unified.mjs';
const token = 'secret-token-do-not-log';
const env = { META_UNIFIED_ACCESS_TOKEN: token };
const response = (data, status = 200) => Response.json(data, { status });
const business = { client_business_id: '423' };
const target = { id: '12345', username: 'vierdaagselogeren' };
const mock = (accounts, b = business) => async (input, options) => {
  const url = new URL(input);
  assert.equal(url.origin, 'https://graph.facebook.com');
  assert.equal(options.method, 'GET');
  assert.equal(options.redirect, 'error');
  assert.equal(options.headers.Authorization, 'Bearer ' + token);
  assert.equal(url.searchParams.has('access_token'), false);
  return url.pathname.endsWith('/me') ? response(b) : response(accounts);
};

test('no token means no network', async () => {
  const s = await validateUnifiedInstagram({ env: {}, fetchImpl: () => assert.fail('network') });
  assert.equal(s.status, 'not_configured');
});
test('assigned professional account is verified and no credential is returned', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: mock({ data: [target] }) });
  assert.equal(s.connected, true);
  assert.equal(s.userId, target.id);
  assert.equal(s.businessId, business.client_business_id);
  assert.equal(s.livePublish, false);
  assert.ok(!JSON.stringify(s).includes(token));
});
test('personal or other business account is refused', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: mock({ data: [{ id: '12', username: 'personal' }] }) });
  assert.equal(s.status, 'account_not_assigned');
  assert.equal(s.userId, null);
});
test('ambiguous account refused', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: mock({ data: [target, { ...target, id: '999' }] }) });
  assert.equal(s.status, 'ambiguous_account');
});
test('API failure does not expose response, URL or token', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: async () => response({error:{code:190,message:token}}, 400) });
  assert.equal(s.status, 'invalid_credentials');
  assert.ok(!JSON.stringify(s).includes(token));
});
test('transport errors do not expose credentials', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: async () => { throw new Error(token); } });
  assert.equal(s.status, 'unavailable');
  assert.ok(!JSON.stringify(s).includes(token));
});
test('malformed provider response is rejected', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: mock({ data: [target] }, {client_business_id: 123}) });
  assert.equal(s.status, 'invalid_response');
});
test('pagination reuses only the cursor, never a provider-supplied URL', async () => {
  let n = 0;
  const s = await validateUnifiedInstagram({ env, fetchImpl: async input => {
    const u = new URL(input);
    assert.equal(u.origin, 'https://graph.facebook.com');
    if (++n === 1) return response(business);
    if (n === 2) return response({ data: [], paging: { next: 'https://malicious.test/', cursors: { after: 'next' } } });
    assert.equal(u.searchParams.get('after'), 'next');
    return response({ data: [target] });
  } });
  assert.equal(s.connected, true);
});
test('incomplete pagination cannot validate even a matching username', async () => {
  const s = await validateUnifiedInstagram({ env, fetchImpl: mock({ data: [target], paging: { next: 'https://example.test' } }) });
  assert.equal(s.status, 'incomplete_results');
  assert.equal(s.connected, false);
});
