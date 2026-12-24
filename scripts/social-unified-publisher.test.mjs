import test from 'node:test';
import assert from 'node:assert/strict';
import { createGraphClient, toJpeg, liveUnifiedEnabled, runUnifiedDue, signedMediaUrl, validMediaSignature } from '../packages/social-engine/src/unified-publisher.mjs';
import { digest, recordPublicationSnapshot, assertPublicationApproval } from '../packages/social-engine/src/publish-approval.mjs';
import { ownerSuppliedRightsAudit } from '../packages/social-engine/src/rights.mjs';
import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';

const env={VERCEL_ENV:'production',SOCIAL_LIVE_PUBLISH:'1',SOCIAL_UNIFIED_LIVE:'1',SOCIAL_PUBLISH_PAUSED:'0',SOCIAL_PUBLISH_MEDIA_KEY:'x'.repeat(48),SOCIAL_UNIFIED_ACCOUNT_ID:'123',SOCIAL_PUBLICATION_NOT_BEFORE:'2026-01-01T00:00:00Z',META_UNIFIED_ACCESS_TOKEN:'mock-token'};
const bytes=Buffer.from('render-bytes');
function fixture(format='photo') {
  const post={id:'post-1',brandId:'vierdaagse-logeren',batchId:'batch',format,caption:'Caption',platforms:['instagram'],status:'scheduled',scheduledAt:'2026-12-24T10:00:00Z',contentVersion:1,approvedContentVersion:1,renderHash:digest(bytes),approvedRenderHash:digest(bytes),renderPath:'/tmp/one.png',visualGate:{ok:true},contentGate:{ok:true},sources:[],history:[{actor:'owner',action:'scheduled',scheduledAt:'2026-12-24T10:00:00Z'}],media:[]};
  const media=[];
  if(format==='photo'){post.media=['photo'];post.sourcePhotoId='photo';media.push({id:'photo',hash:'abc',rightsAudit:ownerSuppliedRightsAudit('abc')});}
  if(format==='carousel')post.slides=[0,1,2].map(index=>({index,renderPath:'/tmp/'+index+'.png',reviewStatus:'approved',visualGate:{ok:true}}));
  const state={posts:[post],media,approvalLog:[{user:'owner',action:'approved',postId:post.id,contentVersion:1}],publishLog:[]};
  recordPublicationSnapshot(state,post,'owner',()=>bytes);
  return {state,post};
}
function memoryDb(){
  const rows=new Map(),assets=new Map();
  return {rows,assets,get:async id=>structuredClone(rows.get(id)),insert:async(id,job)=>{if(rows.has(id))return false;rows.set(id,structuredClone(job));return true;},saveJob:async(id,job)=>rows.set(id,structuredClone(job)),getRender:async()=>bytes,putAsset:async(id,b)=>assets.set(id,b),getAsset:async id=>assets.get(id)};
}
function options(db,overrides={}){
  const events=[];
  let next=100;
  const graph={quota:async()=>events.push('quota'),create:async(a,b)=>{events.push({create:b});return String(++next);},ready:async()=> 'FINISHED',publish:async(a,id)=>{events.push({publish:id});return '999';}};
  return {events,opts:{db,env,now:new Date('2027-01-01'),currentSources:new Map(),encode:async()=>Buffer.from('jpeg'),accountCheck:async()=>({connected:true,userId:'123'}),graphFactory:()=>graph,sleep:async()=>{},...overrides},graph};
}
test('preview and all missing live gates fail closed before Meta access',async()=>{
  for(const patch of [{VERCEL_ENV:'preview'},{SOCIAL_LIVE_PUBLISH:'0'},{SOCIAL_UNIFIED_LIVE:'0'},{SOCIAL_PUBLISH_PAUSED:'1'},{SOCIAL_PUBLISH_PAUSED:undefined},{SOCIAL_UNIFIED_ACCOUNT_ID:''},{SOCIAL_PUBLISH_MEDIA_KEY:''},{SOCIAL_PUBLICATION_NOT_BEFORE:''}]){
    const bad={...env,...patch};assert.equal(liveUnifiedEnabled(bad),false);
    await assert.rejects(runUnifiedDue(fixture().state,{env:bad,accountCheck:()=>assert.fail('network')}),/niet vrijgegeven/);
  }
});
test('photo: durable publishing marker exists before irreversible call',async()=>{
  const {state,post}=fixture(),db=memoryDb(),{opts,events,graph}=options(db);
  graph.publish=async()=>{assert.equal((await db.get('instagram-job:'+post.id)).status,'publishing');events.push('published');return '999';};
  const r=await runUnifiedDue(state,opts);assert.equal(r[0].status,'published');assert.equal(post.status,'published');assert.equal(state.publishLog[0].externalMediaId,'999');
  assert.equal((await db.get('instagram-job:'+post.id)).status,'published');
  assert.equal((await runUnifiedDue(state,opts)).length,0);
  assert.equal(events.filter(x=>x==='published').length,1);
});
test('carousel creates ordered children and one parent, publishes only parent',async()=>{
  const {state}=fixture('carousel'),db=memoryDb(),{opts,events}=options(db);
  await runUnifiedDue(state,opts);
  const creates=events.filter(x=>x.create).map(x=>x.create);
  assert.equal(creates.length,4);assert.ok(creates.slice(0,3).every(x=>x.is_carousel_item===true));
  assert.equal(creates[3].children,'101,102,103');assert.equal(creates[3].media_type,'CAROUSEL');
  assert.deepEqual(events.filter(x=>x.publish),[{publish:'104'}]);
});
test('timeout after publishing is never retried, even when original state save was lost',async()=>{
  const {state}=fixture(),db=memoryDb(),{opts,graph}=options(db);let attempts=0;
  graph.publish=async()=>{attempts++;throw new Error('timeout');};
  assert.equal((await runUnifiedDue(state,opts))[0].status,'requires_reconciliation');
  assert.equal((await runUnifiedDue(state,opts))[0].status,'requires_reconciliation');
  assert.equal(attempts,1);
});
test('successful job survives loss of state write and reconciles without publish',async()=>{
  const db=memoryDb(),{opts,events}=options(db),first=fixture();
  await runUnifiedDue(first.state,opts);
  const old=fixture();old.post.instagramApproval=first.post.instagramApproval;
  assert.equal((await runUnifiedDue(old.state,opts))[0].status,'published');
  assert.equal(events.filter(x=>x.publish).length,1);
});
test('rights, caption, hash, source, post version, warning and schedule changes block live',async()=>{
  const cases=[
    ({state})=>state.media[0].rightsAudit.status='blocked',
    ({post})=>post.caption='Changed',
    ({post})=>post.renderHash='different',
    ({post})=>post.staleSource=true,
    ({post})=>post.contentVersion=2,
    ({post})=>post.warnings=['new warning'],
    ({post})=>post.history=[],
    ({post})=>post.instagramApproval=null,
  ];
  for(const change of cases){
    const f=fixture();change(f);const {opts,events}=options(memoryDb());
    assert.equal((await runUnifiedDue(f.state,opts))[0].status,'blocked');assert.equal(events.length,0);
  }
});
test('changed website source fails before job',async()=>{
  const {post,state}=fixture();
  post.sources=[{type:'website',sourceId:'a',contentHash:'old'}];
  recordPublicationSnapshot(state,post,'owner',()=>bytes);
  assert.throws(()=>assertPublicationApproval(state,post,()=>bytes,new Map([['a','new']])),/Websitebron/);
});
test('old simulation and not-due posts are not published',async()=>{
  const {post,state}=fixture();post.status='published_simulated';const {opts,events}=options(memoryDb());assert.deepEqual(await runUnifiedDue(state,opts),[]);
  post.status='scheduled';post.scheduledAt='2030-01-01';assert.deepEqual(await runUnifiedDue(state,opts),[]);assert.equal(events.length,0);
});
test('manual publish may send a future scheduled post when explicitly allowed',async()=>{
  const {state,post}=fixture(),db=memoryDb(),{opts,events}=options(db);
  post.scheduledAt='2030-01-01T10:00:00Z';post.history=[{actor:'owner',action:'scheduled',scheduledAt:post.scheduledAt}];
  recordPublicationSnapshot(state,post,'owner',()=>bytes);
  assert.deepEqual(await runUnifiedDue(state,opts),[]);assert.equal(events.length,0);
  opts.allowFuture=true;opts.allowPost=p=>p.id===post.id;
  const r=await runUnifiedDue(state,opts);assert.equal(r[0].status,'published');assert.equal(post.status,'published');
});
test('wrong linked account fails before Graph client',async()=>{
  const {opts}=options(memoryDb(),{accountCheck:async()=>({connected:true,userId:'456'}),graphFactory:()=>assert.fail('network')});
  await assert.rejects(runUnifiedDue(fixture().state,opts),/doelaccount/);
});
test('signed media is exact, expires, and cannot be altered',()=>{
  const now=1000000000,key=env.SOCIAL_PUBLISH_MEDIA_KEY;
  const url=new URL(signedMediaUrl('instagram-job:post-1','instagram-asset:post-1:0',key,now));
  const params=Object.fromEntries(url.searchParams);
  assert.equal(validMediaSignature(params,key,now),true);
  assert.equal(validMediaSignature({...params,asset:'instagram-asset:post-1:1'},key,now),false);
  assert.equal(validMediaSignature(params,key,now+901000),false);
  assert.equal(validMediaSignature(params,'y'.repeat(48),now),false);
});
test('Graph client only sends credentials in header; rejects arbitrary path and sanitized errors',async()=>{
  const calls=[];
  const g=createGraphClient('secret',async(url,request)=>{calls.push({url,request});return Response.json({id:'123'});});
  assert.equal(await g.create('456',{image_url:'https://example.test/a.jpg'}),'123');
  assert.equal(calls[0].request.headers.Authorization,'Bearer secret');assert.ok(!calls[0].url.includes('secret'));
  await assert.rejects(g.create('https://evil.test',{}),/Ongeldig Meta-object/);
  const bad=createGraphClient('secret',async()=>Response.json({error:{message:'secret'}},{status:400}));
  await assert.rejects(bad.publish('456','123'),e=>!e.message.includes('secret'));
});
test('conditional DB lock serializes independent workers',async()=>{
  const store=new Map();
  const request=async(table,{method='GET',query='',body}={})=>{
    const params=new URLSearchParams(query),id=params.get('id')?.slice(3);
    if(method==='POST'){if(store.has(body.id))return [];store.set(body.id,structuredClone(body.state));return [{id:body.id}];}
    if(method==='PATCH'){if(store.get(id)?.owner!==params.get('state->>owner')?.slice(3))return [];store.set(id,structuredClone(body.state));return [{id}];}
    return store.has(id)?[{state:store.get(id)}]:[];
  };
  const db1=createPublishDb(request),db2=createPublishDb(request);
  let release,entered;
  const active=new Promise(r=>entered=r),block=new Promise(r=>release=r);
  const first=db1.withLock(async()=>{entered();await block;});
  await active;await assert.rejects(db2.withLock(async()=>assert.fail('double claim')),/bezig/);
  release();await first;await db2.withLock(async()=>{});
});

test('real JPEG conversion and aspect-ratio gate', async t=>{
  let sharp;
  try {sharp=(await import('sharp')).default;} catch(e) {if(e.code==='ERR_MODULE_NOT_FOUND') return t.skip('sharp niet lokaal geïnstalleerd; draait in Vercel-build'); throw e;}
  const bytes=await sharp({create:{width:1080,height:1350,channels:3,background:'#435848'}}).png().toBuffer();
  const output=await toJpeg(bytes);
  const meta=await sharp(output).metadata();
  assert.equal(meta.format,'jpeg');assert.equal(meta.width,1080);assert.equal(meta.height,1350);
  const invalid=await sharp({create:{width:100,height:800,channels:3,background:'white'}}).png().toBuffer();
  await assert.rejects(toJpeg(invalid),/afmetingen/);
});

test('dashboard pause after durable marker blocks irreversible request',async()=>{
 const {state,post}=fixture(),db=memoryDb(),{opts,events}=options(db);
 opts.policyCheck=async()=>{if((await db.get('instagram-job:'+post.id))?.status==='publishing')throw Error('paused');};
 const r=await runUnifiedDue(state,opts);assert.equal(r[0].status,'failed_pre_publish');assert.equal(events.filter(x=>x.publish).length,0);
 assert.equal((await runUnifiedDue(state,opts))[0].status,'failed_pre_publish');
});
test('target selection never creates another post',async()=>{
 const {state,post}=fixture(),db=memoryDb(),{opts,events}=options(db);
 opts.allowPost=p=>p.id!==post.id;
 assert.deepEqual(await runUnifiedDue(state,opts),[]);assert.equal(events.length,0);
});

test('individual review records verified durable renders only after explicit warning approval; empty bulk selection is a no-op',async()=>{
  const {approveBatchPost,approveBatchPosts}=await import('../packages/social-engine/src/batch.mjs');
  for(const format of ['photo','carousel']){
    const {state,post}=fixture(format);
    post.status='pending_review';post.scheduledAt=null;post.instagramApproval=null;post.warnings=['Controleer bron.'];
    state.batches=[{id:post.batchId,postIds:[post.id],status:'review'}];state.approvalLog=[];
    assert.deepEqual(approveBatchPosts(state,post.batchId,[]).approved,[]);
    assert.deepEqual(approveBatchPosts(state,post.batchId).blocked,[post.id]);
    assert.throws(()=>approveBatchPost(state,post.id,'owner',false,()=>bytes),/waarschuwingen/);
    const approved=approveBatchPost(state,post.id,'owner',true,()=>bytes);
    assert.equal(approved.status,'approved');assert.ok(approved.instagramApproval?.hash);
    assert.equal(approved.scheduledAt,null);assert.equal(state.publishLog.length,0);
    assert.equal(state.approvalLog.length,1);
    assert.throws(()=>approveBatchPost(state,post.id,'owner',true,()=>bytes),/review/);
  }
});
