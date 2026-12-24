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

test('publication quota preflight only reads the assigned professional account and never mutates Meta',async()=>{
  const {inspectUnifiedPublicationQuota}=await import('../packages/social-engine/src/instagram-unified.mjs');
  const calls=[];
  const result=await inspectUnifiedPublicationQuota({env,fetchImpl:async(input,options)=>{
    const u=new URL(input);
    assert.equal(options.method,'GET');assert.equal(u.origin,'https://graph.facebook.com');
    assert.equal(u.searchParams.has('access_token'),false);assert.equal(options.headers.Authorization,'Bearer '+token);
    calls.push(u.pathname);
    if(u.pathname.endsWith('/me'))return response(business);
    if(u.pathname.endsWith('/assigned_instagram_accounts'))return response({data:[target]});
    assert.equal(u.pathname,'/v27.0/12345/content_publishing_limit');
    assert.equal(u.searchParams.get('fields'),'quota_usage,config');
    return response({data:[{quota_usage:2,config:{quota_total:100}}]});
  }});
  assert.deepEqual(result,{connected:true,accountId:'12345',status:'quota_available',quota:{used:2,limit:100}});
  assert.equal(calls.length,3); assert.ok(!JSON.stringify(result).includes(token));
});
test('quota preflight blocks exhausted, malformed and rejected responses without exposing credentials', async()=>{
  const {inspectUnifiedPublicationQuota}=await import('../packages/social-engine/src/instagram-unified.mjs');
  for(const [reply,expected] of [
    [response({data:[{quota_usage:100,config:{quota_total:100}}]}),'quota_exhausted'],
    [response({data:[]}),'invalid_response'],
    [response({error:{code:200,message:token}},403),'invalid_credentials'],
  ]){
    const r=await inspectUnifiedPublicationQuota({env,fetchImpl:async(input)=>{
      const u=new URL(input);
      if(u.pathname.endsWith('/me'))return response(business);
      if(u.pathname.endsWith('/assigned_instagram_accounts'))return response({data:[target]});
      return reply;
    }});
    assert.equal(r.status,expected);assert.ok(!JSON.stringify(r).includes(token));
  }
});
