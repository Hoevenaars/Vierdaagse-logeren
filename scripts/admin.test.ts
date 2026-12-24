import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORIGIN, OWNER_ID, SESSION, FLOW, SESSION_SECONDS, issueSession, validSession, newFlow, verifyFlow } from '../src/lib/admin-auth.mjs';
import { FAIL_LIMIT, inspectMemoryLock, recordMemoryEvent, resetMemoryLoginGuard } from '../src/lib/admin-login-guard.mjs';
import login from '../api/auth.ts';
import callback from '../api/callback.ts';
import leads from '../api/admin-leads.ts';
process.env.VIERDAAGSE_AUTH_STORE='memory';
process.env.VIERDAAGSE_ADMIN_SESSION_KEY='fictional-local-test-session-key-'.repeat(4);
process.env.VIERDAAGSE_ADMIN_DB_KEY='fictional-local-test-admin-key';
process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY='fictional-local-test-publishable-key';
process.env.VIERDAAGSE_DB_URL='https://database.example.invalid';
process.env.OAUTH_GITHUB_CLIENT_ID='fictional-local-test-client-id';
process.env.OAUTH_GITHUB_CLIENT_SECRET='fictional-local-test-client-secret';
function req(method='GET',extra:any={}) {return {method,query:{},headers:{host:new URL(ORIGIN).host},...extra};}
function res() {const h:Record<string,any>={};return {h,statusCode:200,body:undefined as any,setHeader(key:string,value:any){h[key.toLowerCase()]=value;},status(code:number){this.statusCode=code;return this;},json(body:any){this.body=body;return this;},send(body:any){this.body=body;return this;},end(){return this;},writeHead(code:number,headers:any){this.statusCode=code;for(const [k,v] of Object.entries(headers))this.setHeader(k,v);return this;}};}
const authorized=(extra:any={})=>({host:new URL(ORIGIN).host,cookie:SESSION+'='+issueSession(),...extra});
test('admin links to the social content machine',()=>{
  const admin=readFileSync('public/admin/index.html','utf8');
  const studio=readFileSync('public/studio/index.html','utf8');
  assert.match(admin,/href="\/studio\/"/);
  assert.match(admin,/Contentmachine/);
  assert.match(studio,/href="\/admin\/"/);
  assert.match(studio,/Campingconcepten/);
  assert.match(studio,/Nieuwe contentbatch/);
  assert.match(studio,/data-tab="content"/);
  assert.match(studio,/data-tab="planning"/);
  assert.match(studio,/data-tab="settings"/);
  assert.match(studio,/id="review-feedback"/);
  assert.match(studio,/id="review-pending"/);
  assert.match(studio,/id="review-all"/);
  assert.ok(studio.indexOf('id="review"') < studio.indexOf('id="machine-form"'));
  assert.match(studio,/id="machine-form"/);
  assert.match(studio,/id="machine-pause"/);
  assert.match(studio,/id="machine-manual"/);
  assert.match(studio,/id="machine-auto"/);
  assert.match(studio,/id="machine-publish"/);
  assert.match(studio,/Fotorechtencontrole/);
  assert.match(studio,/name="tags"/);
});
test('sessions are signed, expire and reject tampering',()=>{
  const now=1000000,t=issueSession(now),r=req('GET',{headers:{cookie:SESSION+'='+t}});
  assert.equal(validSession(r,now),true);
  assert.equal(validSession(r,now+SESSION_SECONDS*1000),false);
  assert.equal(validSession(req(),now),false);
  assert.equal(validSession(req('GET',{headers:{cookie:SESSION+'='+t.slice(0,-2)+'xx'}}),now),false);
});
test('login uses fixed callback, signed state and PKCE without repository scope',async()=>{
  resetMemoryLoginGuard();
  const r=res();await login(req(),r);
  assert.equal(r.statusCode,302);
  const u=new URL(r.h.location);
  assert.equal(u.searchParams.get('redirect_uri'),ORIGIN+'/api/callback');
  assert.equal(u.searchParams.get('scope'),'read:user');
  assert.equal(u.searchParams.get('code_challenge_method'),'S256');
  assert.ok(u.searchParams.get('state'));
  assert.match(r.h['set-cookie'],/HttpOnly; Secure; SameSite=Lax/);
  const flow=newFlow(1000000),request=req('GET',{headers:{cookie:FLOW+'='+flow.token}});
  assert.ok(verifyFlow(request,flow.state,1000000));
  assert.equal(verifyFlow(request,'wrong',1000000),null);
  assert.equal(verifyFlow(request,flow.state,1600001),null);
});
test('callback refuses missing state and only creates a session for the owner',async()=>{
  resetMemoryLoginGuard();
  const bad=res();await callback(req(),bad);
  assert.equal(bad.statusCode,303);assert.match(bad.h.location,/login=failed/);
  const original=globalThis.fetch;
  try{
    for(const id of [OWNER_ID+1,OWNER_ID]){
      const flow=newFlow(),r=res();let calls=0;
      globalThis.fetch=async()=>new Response(JSON.stringify(++calls===1?{access_token:'fictional-token'}:{id}),{status:200});
      await callback(req('GET',{query:{code:'fictional-code',state:flow.state},headers:{host:new URL(ORIGIN).host,cookie:FLOW+'='+flow.token}}),r);
      assert.equal(calls,2);assert.equal(r.statusCode,303);
      if(id===OWNER_ID){
        assert.ok(Array.isArray(r.h['set-cookie']));
        const token=r.h['set-cookie'].find((s:string)=>s.startsWith(SESSION+'=')).split(';')[0];
        assert.ok(validSession(req('GET',{headers:{cookie:token}})));
        assert.ok(!JSON.stringify(r.h).includes('fictional-token'));
      }else{assert.match(r.h.location,/login=denied/);assert.equal(Array.isArray(r.h['set-cookie']),false);}
    }
  }finally{globalThis.fetch=original;}
});
test('lead API rejects unauthorized and cross-origin updates before database access',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>{throw Error('Unexpected database call');};
  try{
    const r=res();await leads(req(),r);assert.equal(r.statusCode,401);assert.equal(r.h['cache-control'],'private, no-store, max-age=0');
    const x=res();await leads(req('PATCH',{headers:authorized({origin:'https://other.example.invalid'})}),x);assert.equal(x.statusCode,403);
    const y=res();await leads(req('PATCH',{headers:authorized({origin:ORIGIN,'content-type':'application/json'}),body:{id:'bad',status:'closed'}}),y);assert.equal(y.statusCode,400);
  }finally{globalThis.fetch=original;}
});
test('authenticated read and status update are restricted to the lead table',async()=>{
  const original=globalThis.fetch;
  const id='00000000-0000-4000-8000-000000000001';let calls=0;
  try{
    globalThis.fetch=async(input,options:any)=>{calls++;const u=new URL(String(input));assert.equal(u.pathname,'/rest/v1/vierdaagse_aanmeldingen');assert.ok(options.headers['x-vierdaagse-admin-key']);
      if(options.method==='PATCH'){assert.equal(u.searchParams.get('id'),'eq.'+id);assert.deepEqual(JSON.parse(options.body),{status:'closed'});return new Response(JSON.stringify([{id,status:'closed'}]));}
      assert.equal(u.searchParams.get('limit'),'251');return new Response(JSON.stringify([{id,kind:'walker',status:'new'}]));};
    const r=res();await leads(req('GET',{headers:authorized()}),r);assert.equal(r.statusCode,200);assert.equal(r.body.rows.length,1);assert.equal(r.body.hasMore,false);
    const p=res();await leads(req('PATCH',{headers:authorized({origin:ORIGIN,'content-type':'application/json'}),body:{id,status:'closed'}}),p);assert.equal(p.statusCode,200);assert.equal(p.body.status,'closed');
    const extra=res();await leads(req('PATCH',{headers:authorized({origin:ORIGIN,'content-type':'application/json'}),body:{id,status:'closed',email:'other@example.invalid'}}),extra);assert.equal(extra.statusCode,400);assert.equal(calls,2);
    const logout=res();await leads(req('POST',{headers:authorized({origin:ORIGIN})}),logout);assert.equal(logout.statusCode,204);assert.match(logout.h['set-cookie'][0],/Max-Age=0/);
  }finally{globalThis.fetch=original;}
});
test('three failed admin logins lock one IP for an hour without locking another IP',async()=>{
  resetMemoryLoginGuard();
  const attacker={host:new URL(ORIGIN).host,'x-real-ip':'203.0.113.10'};
  for(let i=0;i<FAIL_LIMIT;i++){
    const r=res();
    await callback(req('GET',{headers:attacker}),r);
    assert.equal(r.statusCode,303);
  }
  assert.equal(inspectMemoryLock('203.0.113.10').locked,true);
  const blocked=res();
  await login(req('GET',{headers:attacker}),blocked);
  assert.equal(blocked.statusCode,303);
  assert.match(blocked.h.location,/login=locked/);
  const other=res();
  await login(req('GET',{headers:{host:new URL(ORIGIN).host,'x-real-ip':'198.51.100.20'}}),other);
  assert.equal(other.statusCode,302);
  recordMemoryEvent('203.0.113.10','success');
  assert.equal(inspectMemoryLock('203.0.113.10').locked,false);
});
test('a successful owner login clears the failure count for that IP',async()=>{
  resetMemoryLoginGuard();
  const headers={host:new URL(ORIGIN).host,'x-real-ip':'203.0.113.30'};
  const bad=res();await callback(req('GET',{headers}),bad);
  assert.equal(inspectMemoryLock('203.0.113.30').failures,1);
  const original=globalThis.fetch;
  try{
    const flow=newFlow(),r=res();let calls=0;
    globalThis.fetch=async()=>new Response(JSON.stringify(++calls===1?{access_token:'fictional-token'}:{id:OWNER_ID}),{status:200});
    await callback(req('GET',{query:{code:'fictional-code',state:flow.state},headers:{...headers,cookie:FLOW+'='+flow.token}}),r);
    assert.equal(r.statusCode,303);
    assert.equal(inspectMemoryLock('203.0.113.30').failures,0);
  }finally{globalThis.fetch=original;}
});
