import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeStockCaptions, prepareNextAutomatic } from '../packages/social-engine/src/automatic-stock.mjs';
import { digest, assertPublicationApproval, AUTOMATIC_ACTOR } from '../packages/social-engine/src/publish-approval.mjs';
import { ownerSuppliedRightsAudit } from '../packages/social-engine/src/rights.mjs';
import { stripSfeerbeeldFooter, socialCaption, withEditorialCopy } from '../packages/social-engine/src/social-editorial.mjs';
const bytes=Buffer.from('render-bytes'),now=new Date('2026-12-26T18:00:00Z');
const currentSources=new Map([['a','current']]);
function fixture(id='a',patch={}){
 const post={id,brandId:'vierdaagse-logeren',batchId:'b',format:'photo',caption:'Caption\n\nSfeerimpressie; geen specifieke accommodatie.',platforms:['instagram'],status:'pending_review',scheduledAt:null,contentVersion:1,renderHash:digest(bytes),renderPath:'/tmp/one.png',visualGate:{ok:true},contentGate:{ok:true},sources:[{type:'website',sourceId:'a',contentHash:'current'}],history:[],media:['photo'],sourcePhotoId:'photo',...patch};
 const photo={id:'photo',hash:'abc',rightsAudit:ownerSuppliedRightsAudit('abc')};
 const state={posts:[post],media:[photo],approvalLog:[],publishLog:[]};
 const jobs=new Map(),db={get:async id=>jobs.get(id),getRender:async()=>bytes};
 return {post,state,photo,db,jobs};
}
test('legacy footer is removed exactly, not other copy or required credit',async()=>{
 const f=fixture();f.post.status='approved';f.post.instagramApproval={actor:'owner'};f.post.caption+='\nFoto: eigenaar';
 await normalizeStockCaptions(f.state,f.db,now);
 assert.equal(f.post.caption,'Caption\n\nFoto: eigenaar');assert.equal(f.post.status,'pending_review');assert.equal(f.post.instagramApproval,null);assert.equal(f.post.contentVersion,2);
 assert.equal(stripSfeerbeeldFooter('Een sfeerbeeld van een wandeling.'),'Een sfeerbeeld van een wandeling.');
 const published=fixture('p',{status:'published'});await normalizeStockCaptions(published.state,published.db,now);assert.match(published.post.caption,/Sfeerimpressie/);
});
test('automatic prepares a valid item and records a distinct immutable approval, not owner approval',async()=>{
 const f=fixture();const id=await prepareNextAutomatic(f.state,{db:f.db,currentSources,now});
 assert.equal(id,f.post.id);assert.equal(f.post.status,'scheduled');assert.equal(f.post.instagramApproval.actor,AUTOMATIC_ACTOR);assert.equal(f.post.scheduledAt,now.toISOString());assert.equal(f.post.caption,'Caption');
 assert.throws(()=>assertPublicationApproval(f.state,f.post,()=>bytes,currentSources),/goedkeuring/i);
 assert.equal(assertPublicationApproval(f.state,f.post,()=>bytes,currentSources,{allowAutomatic:true}).caption,'Caption');
 f.post.caption='Changed';assert.throws(()=>assertPublicationApproval(f.state,f.post,()=>bytes,currentSources,{allowAutomatic:true}),/gewijzigd/);
});
test('blocks unknown warnings, changed website sources, revoked rights, bad render and rejected or future-scheduled content',async()=>{
 for(const patch of [{warnings:['unknown']},{sources:[{type:'website',sourceId:'a',contentHash:'stale'}]},{visualGate:{ok:false}},{contentGate:{ok:false}},{status:'rejected'},{status:'scheduled',scheduledAt:'2026-12-27T18:00:00Z'}]){
   const f=fixture('p',patch);assert.equal(await prepareNextAutomatic(f.state,{db:f.db,currentSources,now}),null);
 }
 const f=fixture();f.photo.rightsAudit.status='blocked';assert.equal(await prepareNextAutomatic(f.state,{db:f.db,currentSources,now}),null);
 const r=fixture();r.db.getRender=async()=>Buffer.from('wrong');assert.equal(await prepareNextAutomatic(r.state,{db:r.db,currentSources,now}),null);
});
test('known source-level warnings allowed only on exact current curated copy',async()=>{
 const topic=withEditorialCopy({id:'type-camping'});
 const f=fixture('p',{topicId:topic.id,caption:socialCaption(topic),warnings:['Tijdsgevoelige datum of periode; controleer actualiteit.']});
 assert.equal(await prepareNextAutomatic(f.state,{db:f.db,currentSources,now}),'p');
 const r=fixture('p',{topicId:topic.id,caption:'An edited claim',warnings:['Tijdsgevoelige datum of periode; controleer actualiteit.']});
 assert.equal(await prepareNextAutomatic(r.state,{db:r.db,currentSources,now}),null);
});
test('carousel must have all valid renders and slides and rights',async()=>{
 const f=fixture('p',{format:'carousel',slides:[0,1,2].map(index=>({index,renderPath:'/tmp/'+index+'.png',reviewStatus:'pending_review',visualGate:{ok:true}}))});
 assert.equal(await prepareNextAutomatic(f.state,{db:f.db,currentSources,now}),'p');
 assert.ok(f.post.slides.every(s=>s.reviewStatus==='approved'));
 assert.ok(assertPublicationApproval(f.state,f.post,()=>bytes,currentSources,{allowAutomatic:true}));
});
test('one started or uncertain job owns the day and other stock cannot be selected',async()=>{
 const f=fixture();await prepareNextAutomatic(f.state,{db:f.db,currentSources,now});f.jobs.set('instagram-job:'+f.post.id,{status:'requires_reconciliation'});
 const other=fixture('other').post;f.state.posts.push(other);
 assert.equal(await prepareNextAutomatic(f.state,{db:f.db,currentSources,now:new Date('2026-12-26T18:15:00Z')}),'a');assert.equal(other.status,'pending_review');
});
