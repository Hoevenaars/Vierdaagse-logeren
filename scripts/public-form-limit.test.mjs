import test from 'node:test';
import assert from 'node:assert/strict';
import {publicFormGate} from '../src/lib/public-form-limit.mjs';
const request = new Request('https://example.invalid/api/submit-signup',{headers:{'x-vercel-forwarded-for':'192.0.2.1','x-forwarded-for':'203.0.113.8'}});
test('off mode makes no DB call, observe never blocks, enforce returns 429 or 503, only a keyed hash is stored',async()=>{
 const before={...process.env}; const original=globalThis.fetch; const log=console.info, warn=console.warn;
 let calls=0;
 let reply={allowed:true,retry_after:600};
 let fail=false;
 try {
  console.info=()=>{};console.warn=()=>{};
  process.env.VIERDAAGSE_DB_URL='https://database.example.invalid';
  process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY='test-key';
  process.env.VIERDAAGSE_ADMIN_DB_KEY='test-only-secret';
  globalThis.fetch=async (url,options)=>{
   calls++;
   assert.equal(url,'https://database.example.invalid/rest/v1/rpc/vierdaagse_form_limit_take');
   const body=JSON.parse(options.body);assert.equal(body.p_scope,'signup');
   assert.match(body.p_ip_hash,/^[0-9a-f]{64}$/);assert.equal(JSON.stringify(body).includes('192.0.2.1'),false);
   assert.equal(options.headers['x-vierdaagse-admin-key'],'test-only-secret');
   if(fail)return new Response('error',{status:500});
   return new Response(JSON.stringify(reply));
  };
  delete process.env.VIERDAAGSE_FORM_LIMIT_MODE;
  assert.equal(await publicFormGate(request,'signup'),null);assert.equal(calls,0);
  process.env.VIERDAAGSE_FORM_LIMIT_MODE='observe';
  reply={allowed:false,retry_after:17};
  assert.equal(await publicFormGate(request,'signup'),null);
  process.env.VIERDAAGSE_FORM_LIMIT_MODE='enforce';
  let response=await publicFormGate(request,'signup');assert.equal(response.status,429);assert.equal(response.headers.get('Retry-After'),'17');
  reply={allowed:true,retry_after:600};assert.equal(await publicFormGate(request,'signup'),null);
  fail=true;assert.equal((await publicFormGate(request,'signup')).status,503);
  process.env.VIERDAAGSE_FORM_LIMIT_MODE='observe';assert.equal(await publicFormGate(request,'signup'),null);
 } finally {
  globalThis.fetch=original;console.info=log;console.warn=warn;
  for(const name of ['VIERDAAGSE_DB_URL','VIERDAAGSE_DB_PUBLISHABLE_KEY','VIERDAAGSE_ADMIN_DB_KEY','VIERDAAGSE_FORM_LIMIT_MODE']) {
   if(before[name]===undefined)delete process.env[name];else process.env[name]=before[name];
  }
 }
});
