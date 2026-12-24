import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { TOPICS } from '../packages/social-engine/src/content-pillars.mjs';
import { CAROUSELS } from '../packages/social-engine/src/content-formats.mjs';
import { socialCaption } from '../packages/social-engine/src/social-editorial.mjs';
import { renderGraphic } from '../packages/social-engine/src/graphic-template.mjs';
import { buildPrivateBankMedia } from '../packages/social-engine/src/private-bank.mjs';
import { hydratePrivateBankPhoto } from '../packages/social-engine/src/remote-store.mjs';
import { createBatch, importTexts, processBatchWithPrivateBank, regenerateBatchPost, regenerateBatchPostWithPrivateBank, approveBatchPost, recordRightsAudit } from '../packages/social-engine/src/batch.mjs';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { publicationSnapshot } from '../packages/social-engine/src/publish-approval.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
test('curated captions cover every topic without public website citations; photo credits are retained',()=>{
  const captions=TOPICS.map(t=>socialCaption(t));
  assert.equal(new Set(captions).size,TOPICS.length);
  for(const [i,t] of TOPICS.entries()){
    assert.ok(t.sources.length>0);
    assert.ok(t.captionBody.length>=70);
    assert.match(captions[i],/VierdaagseLogeren\.nl/);
    assert.doesNotMatch(captions[i],/\bBron:|https?:\/\//i);
    assert.match(captions[i],/\n\n/);
  }
  const ownerPhoto={sourceProvenance:{origin:'AI-generated'},rightsAudit:{attributionRequired:true,attributionText:'Foto: Voorbeeld, CC BY 4.0, https://example.com/license'}};
  const caption=socialCaption(TOPICS[0],ownerPhoto);
  assert.ok(caption.includes(ownerPhoto.rightsAudit.attributionText));
  assert.match(caption,/Sfeerimpressie; geen specifieke accommodatie\.$/);
});

test('each carousel slide renders legibly; public source label has no effect; internal source stays',async()=>{
  const root=mkdtempSync(join(tmpdir(),'vl-editorial-'));
  const cover=join(root,'cover.webp');
  await sharp({create:{width:1122,height:1402,channels:3,background:'#53775d'}}).webp().toFile(cover);
  for(const [id,slides] of Object.entries(CAROUSELS)){
    const topic=TOPICS.find(t=>t.id===id);
    assert.ok(topic && slides.length>=3 && slides.length<=5);
    for(const [i,slide] of slides.entries()){
      assert.match(slide.source,/^https:\/\/www\.vierdaagselogeren\.nl/);
      const opts={...slide,width:1080,height:1350,slideIndex:i,slideCount:slides.length,format:'carousel',cta:topic.cta,photo:i===0?cover:undefined};
      const one=join(root,`${id}-${i}.png`);
      const result=await renderGraphic({...opts,sourceLabel:'Bron: https://example.invalid/internal',out:one});
      assert.equal(result.ok,true,`${id} slide ${i+1}: ${result.errors.join(' ')}`);
      assert.equal(result.engine,'v3.0.0');
      const meta=await sharp(one).metadata();
      assert.equal(meta.width,1080);assert.equal(meta.height,1350);
      if(id==='camping-checklist'&&i===0){
        const two=join(root,'without-source.png');
        await renderGraphic({...opts,sourceLabel:'',out:two});
        assert.equal(hash(readFileSync(one)),hash(readFileSync(two)));
      }
    }
  }
});

test('a bank photo becomes a rights-checked carousel cover and regeneration preserves identity but clears old approval',async()=>{
  const root=mkdtempSync(join(tmpdir(),'vl-editorial-cover-'));
  process.env.SOCIAL_MEDIA_ROOT=root;process.env.SOCIAL_STORE_PATH=join(root,'state.json');
  const bytes=await sharp({create:{width:1122,height:1402,channels:3,background:'#59776b'}}).webp().toBuffer();
  const meta={id:'001',filename:'VDL-001-test.webp',width:1122,height:1402,sourceSha256:hash(Buffer.from('original')),sha256:hash(bytes),audience:'walker',category:'camping',lighting:'daylight',people:false,aiGenerated:true,illustrativeOnly:true,notAListing:true,publicationApproved:false};
  const {photo,object}=buildPrivateBankMedia(meta,bytes,{ownerConfirmedAt:'2026-12-24',mediaRoot:root});
  photo.tags=['vierdaagse','nijmegen','camping','wandelen','kamer','brug','bereikbaarheid'];
  const state=emptyState();state.media.push(photo);
  const batch=createBatch(state,{title:'Carousel fixture',periodStart:'2027-07-12',periodEnd:'2027-08-13',requestedCount:1,walkerShare:100,providerShare:0,sourceMode:'owner',platformMode:'instagram',formatMix:{photo:0,carousel:100,graphic:0}});
  importTexts(state,batch.id,[{body:'Wandelaars zoeken een slaapplek rond Nijmegen voor de Vierdaagse.',audience:'walker',tags:['vierdaagse']}]);
  const result=await processBatchWithPrivateBank(state,batch.id,'owner',p=>hydratePrivateBankPhoto(p,{root,enabled:true,request:async()=>[object]}));
  const post=result.posts.find(p=>p.format==='carousel');
  assert.ok(post);assert.equal(post.status,'pending_review');
  assert.equal(post.sourcePhotoId,photo.id);assert.equal(post.slides[0].sourcePhotoId,photo.id);
  assert.equal(post.rightsStatus,'verified');
  assert.match(post.caption,/Sfeerimpressie; geen specifieke accommodatie\.$/);
  assert.ok(post.sources.length);
  assert.doesNotMatch(post.caption,/\bBron:/i);
  approveBatchPost(state,post.id,'owner');
  assert.ok(post.instagramApproval);
  assert.equal(publicationSnapshot(state,post).rights[0].id,photo.id);
  const oldRender=post.renderPath;
  const updated=regenerateBatchPost(state,post.id,'owner');
  assert.equal(updated.id,post.id);assert.equal(updated.status,'pending_review');
  assert.equal(updated.instagramApproval,null);assert.equal(updated.scheduledAt,null);
  assert.notEqual(updated.renderPath,oldRender);
  assert.equal(state.posts.filter(p=>p.id===post.id).length,1);
  assert.equal(state.publishLog.length,0);
  // Mimic a legacy text-only card. Explicit regeneration upgrades it without auto-approval.
  updated.sourcePhotoId=null;updated.media=[];updated.slides=updated.slides.map(s=>{const {sourcePhotoId,media,...rest}=s;return rest});
  const newCover=await regenerateBatchPostWithPrivateBank(state,post.id,'owner',p=>hydratePrivateBankPhoto(p,{root,enabled:true,request:async()=>[object]}));
  assert.equal(newCover.sourcePhotoId,photo.id);assert.equal(newCover.slides[0].sourcePhotoId,photo.id);
  assert.equal(newCover.status,'pending_review');
  assert.equal(state.posts.filter(p=>p.id===post.id).length,1);
  recordRightsAudit(state,photo.id,{status:'blocked'},'owner');
  assert.throws(()=>approveBatchPost(state,post.id,'owner'),/fotorechten|rechten/i);
});
