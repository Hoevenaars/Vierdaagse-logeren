import test from 'node:test';
import assert from 'node:assert/strict';
import { digest } from '../packages/social-engine/src/publish-approval.mjs';
import { ownerSuppliedRightsAudit } from '../packages/social-engine/src/rights.mjs';
import { machineSettings,DEFAULT_SETTINGS } from '../packages/social-engine/src/machine-settings.mjs';
import { refillPlan,usableStock,refillTarget } from '../packages/social-engine/src/stock-refill-plan.mjs';
import { generateRefill } from '../packages/social-engine/src/run-stock-refill.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { inventoryWebsiteContent } from '../packages/social-engine/src/content-library.mjs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { recentComparablePosts } from '../packages/social-engine/src/batch.mjs';
const now=new Date('2027-01-20T08:05:00Z'),bytes=Buffer.from('render-bytes');
const settings={...machineSettings(DEFAULT_SETTINGS),mode:'automatic',activatedAt:'2026-12-24T00:00:00Z',postsPerWeek:7,days:[0,1,2,3,4,5,6]};
const sources=new Map([['source','hash']]);
const photo={id:'photo',hash:'abc',rightsAudit:ownerSuppliedRightsAudit('abc')};
function post(id='p',patch={}){
 return {id,batchId:'batch',brandId:'vierdaagse-logeren',platforms:['instagram'],status:'pending_review',format:'photo',audience:'walker',caption:'Een nuttige post met praktische, gecontroleerde informatie.',contentVersion:1,visualGate:{ok:true},contentGate:{ok:true},sources:[{type:'website',sourceId:'source',contentHash:'hash'}],media:['photo'],sourcePhotoId:'photo',history:[],renderPath:'/tmp/'+id+'.png',renderHash:digest(bytes),...patch};
}
const state=(posts=[])=>({posts,media:[structuredClone(photo)],batches:[],sourceUsage:[],publishLog:[],costLog:[],contentLibrary:[{sourceId:'source',contentHash:'hash'}]});
test('buffer is two weeks, refill bounded and no work when sufficient',()=>{
 const s=state(),full=Array.from({length:14},(_,i)=>post('p'+i));
 assert.equal(refillTarget(settings),14);
 assert.equal(refillPlan(s,settings,full,now).count,0);
 assert.equal(refillPlan(s,settings,full.slice(0,13),now).count,1);
 const r=refillPlan(s,settings,[],now);assert.equal(r.count,2);assert.equal(r.batch.walkerShare+r.batch.providerShare,2);
 assert.equal(Object.values(r.batch.formatMix).reduce((a,b)=>a+b,0),100);
});
test('small topups correct audience and format deficits instead of always adding photos',()=>{
 const stock=Array.from({length:13},(_,i)=>post('p'+i));
 const r=refillPlan(state(stock),settings,stock,now);
 assert.equal(r.batch.providerShare,1);
 assert.equal(r.batch.formatMix.carousel,100);
});
test('counts only usable, rights-checked source-current stock with durable renders',async()=>{
 const p=post('good'),stale=post('stale',{sources:[{type:'website',sourceId:'source',contentHash:'old'}]}),missing=post('missing'),blocked=post('blocked',{media:['unknown'],sourcePhotoId:'unknown'}),published=post('published',{status:'published'});
 const s=state([p,stale,missing,blocked,published]);
 const result=await usableStock(s,sources,{availableRenderNames:async()=>new Set(['good.png','stale.png','blocked.png','published.png'])});
 assert.deepEqual(result.map(p=>p.id),['good']);
});
test('automatic rotation protects current stock and posts published within 21 days; manual remains unchanged',()=>{
 const active=post('active'),old=post('old',{status:'published',updatedAt:'2026-12-24T12:00:00Z'}),recent=post('recent',{status:'published',updatedAt:'2027-01-10T12:00:00Z'}),stale=post('stale',{staleSource:true});
 const s=state([active,old,recent,stale]);s.batches=[{id:'auto',automaticRefill:true},{id:'manual'}];
 assert.deepEqual(recentComparablePosts(s,'auto',[],now).map(p=>p.id),['active','recent']);
 assert.deepEqual(recentComparablePosts(s,'manual',[],now).map(p=>p.id),['active','old','recent','stale']);
});
test('refill stages a new state only after render bytes are durably verified; existing state untouched',async()=>{
 const s=state(),stored=new Map(),events=[];
 const db={putRender:async(name,b)=>{events.push('put');stored.set(name,b);},getRender:async name=>{events.push('verify');return stored.get(name);}};
 const generate=async(work,batchId)=>{
   work.posts.push(post('new',{batchId,renderPath:'/tmp/'+batchId+'-1.png'}));
   work.posts.push(post('invalid',{batchId,renderPath:'/tmp/'+batchId+'-2.png',visualGate:{ok:false}}));
 };
 const r=await generateRefill(s,{db,settings,currentSources:sources,now,stock:[],generate,readRender:()=>bytes});
 assert.equal(r.status,'refilled');assert.equal(r.generated,1);assert.deepEqual(events,['put','verify']);
 assert.equal(s.posts.length,0);assert.deepEqual(r.state.posts.map(p=>p.id),['new']);assert.equal(r.state.posts[0].status,'pending_review');
});
test('storage mismatch and owner-only sources never create visible stock',async()=>{
 const s=state(),db={putRender:async()=>{},getRender:async()=>Buffer.from('wrong')};
 const generate=async(work,batchId)=>work.posts.push(post('new',{batchId,renderPath:'/tmp/'+batchId+'-1.png'}));
 const r=await generateRefill(s,{db,settings,currentSources:sources,now,stock:[],generate,readRender:()=>bytes});
 assert.equal(r.status,'needs_attention');assert.equal(r.state,null);assert.equal(s.posts.length,0);
 const owner=await generateRefill(s,{db,settings:{...settings,sourceMode:'owner'},currentSources:sources,now,stock:[],generate:()=>assert.fail('should not generate')});
 assert.equal(owner.status,'needs_attention');
});

test('real curated batch generation renders and stores new graphic posts without manual approval',async()=>{
 const root=mkdtempSync(join(tmpdir(),'vl-refill-real-'));
 process.env.SOCIAL_MEDIA_ROOT=root;process.env.SOCIAL_STORE_PATH=join(root,'state.json');
 const s=emptyState(),stored=new Map(),db={putRender:async(name,bytes)=>stored.set(name,bytes),getRender:async name=>stored.get(name)};
 const actualSources=new Map(inventoryWebsiteContent().map(source=>[source.sourceId,source.contentHash]));
 const r=await generateRefill(s,{db,settings:{...settings,walkerPercent:100,formatMix:{photo:0,carousel:0,graphic:100}},currentSources:actualSources,now,stock:[]});
 assert.equal(r.status,'refilled');assert.ok(r.generated>=1);assert.equal(r.state.posts.length,r.generated);
 assert.ok(r.state.posts.every(p=>p.status==='pending_review'&&p.visualGate.ok&&p.contentGate.ok));
 assert.ok(stored.size>=r.generated);
});
