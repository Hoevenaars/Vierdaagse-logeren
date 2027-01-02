import test from 'node:test';
import assert from 'node:assert/strict';
import { runDailyStories,facebookStoryGraph,storyJpeg,alertStoryFailures } from '../packages/social-engine/src/story-publisher.mjs';
import { createAutomaticApproval,digest } from '../packages/social-engine/src/publish-approval.mjs';
import { validMediaSignature } from '../packages/social-engine/src/unified-publisher.mjs';
const now=new Date('2027-01-02T18:00:00Z'),time=now.toISOString(),bytes=Buffer.from('render'),jpg=Buffer.from('jpeg');
const env={VERCEL_ENV:'production',SOCIAL_DASHBOARD_CONTROL:'1',SOCIAL_DASHBOARD_LOCKDOWN:'0',SOCIAL_LIVE_PUBLISH:'0',SOCIAL_UNIFIED_LIVE:'0',SOCIAL_PUBLISH_PAUSED:'1',SOCIAL_PUBLISH_MEDIA_KEY:'x'.repeat(48),SOCIAL_UNIFIED_ACCOUNT_ID:'123',SOCIAL_PUBLICATION_NOT_BEFORE:'2026-01-01T00:00:00Z',META_UNIFIED_ACCESS_TOKEN:'mock',SOCIAL_FACEBOOK_PAGE_ID:'456',META_FACEBOOK_PAGE_ACCESS_TOKEN:'mock-page'};
function fixture(){
 const p={id:'post-1',brandId:'vierdaagse-logeren',batchId:'b',format:'graphic',caption:'Caption',platforms:['instagram'],status:'scheduled',scheduledAt:time,contentVersion:1,approvedContentVersion:1,renderHash:digest(bytes),approvedRenderHash:digest(bytes),renderPath:'one.png',visualGate:{ok:true},contentGate:{ok:true},sources:[],history:[{actor:'automatic-policy',action:'scheduled',scheduledAt:time}],media:[]};
 const state={posts:[p],media:[],approvalLog:[{user:'automatic-policy',action:'approved',postId:p.id,contentVersion:1}],publishLog:[{postId:p.id,at:time,live:true,instagram:'vierdaagselogeren',externalMediaId:'99'}]};
 p.instagramApproval=createAutomaticApproval(state,p,()=>bytes,new Map(),now);p.status='published';
 const rows=new Map([['instagram-job:'+p.id,{status:'published',approval:p.instagramApproval.hash,accountId:'123',mediaId:'99'}]]),assets=new Map(),events=[];
 const db={get:async id=>structuredClone(rows.get(id)),insert:async(id,j)=>{if(rows.has(id))return false;rows.set(id,structuredClone(j));return true;},saveJob:async(id,j)=>rows.set(id,structuredClone(j)),getRender:async()=>bytes,getAsset:async id=>assets.get(id),putAsset:async(id,b)=>assets.set(id,b)};
 const ig={quota:async()=>{},create:async(a,b)=>{events.push(['ig-create',a,b]);return '100';},ready:async()=> 'FINISHED',publish:async()=>{assert.equal(rows.get('instagram-story-job:'+p.id).status,'publishing');events.push(['ig-publish']);return '101';}};
 const fb={verify:async a=>assert.equal(a,'456'),prepare:async(a,url)=>{events.push(['fb-prepare',a,url]);return '200';},publish:async()=>{assert.equal(rows.get('facebook-story-job:'+p.id).status,'publishing');events.push(['fb-publish']);return '456_201';}};
 const opts={db,env,now,currentSources:new Map(),encode:async()=>jpg,accountCheck:async()=>({connected:true,userId:'123'}),igGraphFactory:()=>ig,fbGraphFactory:()=>fb,sleep:async()=>{}};
 return {state,p,opts,rows,assets,events,ig,fb};
}
test('separate durable daily jobs publish once each, including after state write loss',async()=>{
 const {state,p,opts,rows,events}=fixture();
 await runDailyStories(state,opts);await runDailyStories(state,opts);delete p.storyPublication;await runDailyStories(state,opts);
 assert.equal(rows.get('instagram-story-job:'+p.id).status,'published');assert.equal(rows.get('facebook-story-job:'+p.id).status,'published');
 assert.deepEqual(events.map(x=>x[0]),['ig-create','ig-publish','fb-prepare','fb-publish']);
 const body=events[0][2];assert.equal(body.media_type,'STORIES');
 const params=Object.fromEntries(new URL(body.image_url).searchParams);
 assert.equal(validMediaSignature(params,env.SOCIAL_PUBLISH_MEDIA_KEY),true);
 assert.equal(p.storyPublication.facebook.mediaId,'456_201');
});
test('stale v1 Story asset is never reused by the corrected renderer',async()=>{
 const {state,p,opts,rows,assets}=fixture();
 const oldId='instagram-story-asset:'+p.id+':0',newId='instagram-story-asset:'+p.id+':1';
 assets.set(oldId,Buffer.from('old defective image'));
 await runDailyStories(state,opts);
 assert.equal(rows.get('instagram-story-job:'+p.id).assets[0].id,newId);
 assert.deepEqual(assets.get(newId),jpg);
 assert.equal(assets.get(oldId).toString(),'old defective image');
});
test('missing facebook token does not prevent Instagram Story',async()=>{
 const {state,p,opts,events}=fixture();opts.env={...env,META_FACEBOOK_PAGE_ACCESS_TOKEN:''};
 await runDailyStories(state,opts);assert.equal(p.storyPublication.instagram.status,'published');assert.equal(p.storyPublication.facebook.status,'not_configured');assert.equal(events.length,2);
});
test('public write timeout never replays and Facebook remains independent',async()=>{
 const {state,p,opts,ig,events}=fixture();let calls=0;ig.publish=async()=>{calls++;throw Error('timeout');};
 await runDailyStories(state,opts);await runDailyStories(state,opts);await runDailyStories(state,opts);
 assert.equal(calls,1);assert.equal(p.storyPublication.instagram.status,'requires_reconciliation');assert.equal(p.storyPublication.facebook.status,'published');
});
test('pre-publish failure is retried and stops after three attempts',async()=>{
 const {state,p,opts,ig,rows}=fixture();ig.create=async()=>{throw Error('unavailable');};
 for(let i=0;i<5;i++)await runDailyStories(state,opts);
 assert.equal(rows.get('instagram-story-job:'+p.id).attempts,3);assert.equal(p.storyPublication.facebook.status,'published');
});
test('paused, preview, wrong feed, old feed, and manual posts do not publish',async()=>{
 for(const patch of [f=>f.opts.env={...env,SOCIAL_STORIES_PAUSED:'1'},f=>f.opts.env={...env,VERCEL_ENV:'preview'},f=>f.state.publishLog[0].externalMediaId='abc',f=>f.opts.now=new Date('2027-01-03T18:00:00Z'),f=>f.p.instagramApproval.actor='owner']){
  const f=fixture();patch(f);assert.deepEqual(await runDailyStories(f.state,f.opts),[]);assert.equal(f.events.length,0);
 }
});
test('changed content blocks both channels',async()=>{
 const f=fixture();f.p.caption='changed';await runDailyStories(f.state,f.opts);assert.equal(f.events.length,0);
});
test('Facebook uses page identity, unpublished photo, then photo_stories',async()=>{
 const calls=[];const responses=[{id:'456'},{id:'10'},{success:true,post_id:'456_20'}];
 const graph=facebookStoryGraph('secret',async(url,req)=>{calls.push({url,req});return Response.json(responses.shift());});
 await graph.verify('456');const photo=await graph.prepare('456','https://example.test/a.jpg');assert.equal(await graph.publish('456',photo),'456_20');
 assert.equal(JSON.parse(calls[1].req.body).published,false);assert.equal(JSON.parse(calls[2].req.body).photo_id,'10');assert.ok(calls.every(x=>x.req.headers.Authorization==='Bearer secret'&&!x.url.includes('secret')));
 await assert.rejects(facebookStoryGraph('a',async()=>Response.json({id:'999'})).verify('456'));
});
test('real Story render is portrait JPEG',async t=>{
 let sharp;try{sharp=(await import('sharp')).default;}catch(e){if(e.code==='ERR_MODULE_NOT_FOUND')return t.skip('sharp ontbreekt lokaal');throw e;}
 const input=await sharp({create:{width:1080,height:1350,channels:3,background:'white'}}).png().toBuffer();
 const output=await storyJpeg(input,['Fotograaf: André & Béa']);
 const meta=await sharp(output).metadata();
 assert.equal(meta.width,1080);assert.equal(meta.height,1920);assert.equal(meta.format,'jpeg');
 // The earlier test checked only dimensions: missing-glyph boxes still passed.
 // Inspect the actual rasterized text, including diacritics and escaped markup.
 for(const [top,height,minWidth,minPixels] of [[310,50,480,3000],[1490,50,320,2500],[1556,30,200,700]]){
  const {data,info}=await sharp(output).extract({left:0,top,width:1080,height}).raw().toBuffer({resolveWithObject:true});
  let left=1080,right=-1,count=0;
  for(let y=0;y<height;y++)for(let x=0;x<1080;x++){
   const i=(y*1080+x)*info.channels;
   if(data[i]>190&&data[i+1]>190&&data[i+2]>190){left=Math.min(left,x);right=Math.max(right,x);count++;}
  }
  assert.ok(right-left+1>=minWidth&&count>=minPixels,'Missing or malformed Story text at y='+top);
  assert.ok(Math.abs((left+right)/2-539.5)<8,'Story text should be centered');
 }
 await assert.rejects(storyJpeg(input,['Fotograaf: 🚀']),/Story-publicatie niet beschikbaar/);
});

test('terminal incident alerts only once per post and channel',async()=>{
 const {opts}=fixture();const results=[{channel:'instagram',postId:'post-1',status:'requires_reconciliation'},{channel:'facebook',postId:'post-1',status:'failed_pre_publish',attempts:1}];
 let calls=0;const args={db:opts.db,env:{OWNER_EMAIL:'owner@example.test',RESEND_API_KEY:'fake'},fetchImpl:async()=>{calls++;return Response.json({id:'abc'});}};
 await alertStoryFailures(results,args);await alertStoryFailures(results,args);
 assert.equal(calls,1);
});
