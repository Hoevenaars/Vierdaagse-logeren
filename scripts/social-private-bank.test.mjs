import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, existsSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { emptyState } from '../packages/social-engine/src/engine.mjs';
import { createBatch, importTexts, processBatchWithPrivateBank } from '../packages/social-engine/src/batch.mjs';
import { aiBankCandidate, buildPrivateBankMedia, combinePrivateBankPhotos } from '../packages/social-engine/src/private-bank.mjs';
import { hydratePrivateBankPhoto } from '../packages/social-engine/src/remote-store.mjs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function fixture(id, audience, root, color) {
  const bytes = await sharp({ create:{width:1122,height:1402,channels:3,background:color} }).webp().toBuffer();
  const meta = {id,filename:'VDL-'+id+'-test.webp',width:1122,height:1402,sourceSha256:hash(Buffer.from('original-'+id)),sha256:hash(bytes),
    audience,category:'camping',lighting:'daylight',people:false,aiGenerated:true,illustrativeOnly:true,notAListing:true,publicationApproved:false};
  const item = buildPrivateBankMedia(meta,bytes,{ownerConfirmedAt:'2026-12-24',mediaRoot:root});
  item.photo.tags = ['wandelen','vierdaagse','wandelaars','nijmegen','stad','skyline','omgeving','brug','bereikbaarheid','camping','hotel','kamer','interieur','overnachten','accommodatie','gastvrijheid'];
  return { ...item, bytes, meta };
}

test('private bank requires owner rights, unique source and matching WebP bytes', async () => {
  const root = mkdtempSync(join(tmpdir(),'vl-private-bank-'));
  const {photo, object, meta, bytes} = await fixture('001','walker',root,'#5478a1');
  assert.equal(aiBankCandidate(photo),true);
  assert.equal(photo.publicationApproved,false);
  assert.equal(photo.batchId,null);
  assert.match(object.id,/^originals\/bank-[a-f0-9]{64}\.webp$/);
  assert.equal(photo.sourceProvenance.originalSha256,meta.sourceSha256);
  assert.equal(photo.rightsAudit.fileHash,meta.sha256);
  assert.throws(()=>buildPrivateBankMedia(meta,bytes,{ownerConfirmedAt:null,mediaRoot:root}),/eigenaarbevestiging/);
  assert.throws(()=>buildPrivateBankMedia({...meta,sha256:'f'.repeat(64)},bytes,{ownerConfirmedAt:'2026-12-24',mediaRoot:root}),/Bestandsidentiteit/);
  assert.equal(aiBankCandidate({...photo,rightsConfirmed:false}),false);
  assert.equal(aiBankCandidate({...photo,width:999}),false);
  assert.equal(aiBankCandidate({...photo,sourceProvenance:{...photo.sourceProvenance,notRealListing:false}}),false);
  assert.deepEqual(combinePrivateBankPhotos([], [photo,{...photo,id:'duplicate'}],'walker').map(p=>p.id),[photo.id]);
  assert.deepEqual(combinePrivateBankPhotos([], [photo],'provider'),[]);
});

test('cold batch selects both audiences from private bank and only fetches the selected originals', async () => {
  const root = mkdtempSync(join(tmpdir(),'vl-private-bank-cold-'));
  process.env.SOCIAL_MEDIA_ROOT = root;
  process.env.SOCIAL_STORE_PATH = join(root,'store.json');
  const walker = await fixture('001','walker',root,'#5478a1');
  const provider = await fixture('002','provider',root,'#986f54');
  const data = new Map([[walker.object.id,walker.object],[provider.object.id,provider.object]]);
  const requested = [];
  const request = async (table,{query}) => {
    assert.equal(table,'vierdaagse_social_media');
    const id = new URLSearchParams(query.slice(1)).get('id').slice(3);
    requested.push(id);
    return data.has(id) ? [data.get(id)] : [];
  };
  const loader = photo => hydratePrivateBankPhoto(photo,{request,root,enabled:true});
  const state = emptyState();
  state.media.push(walker.photo,provider.photo);
  const batch = createBatch(state,{title:'Private bank acceptance',periodStart:'2027-07-12',periodEnd:'2027-08-13',requestedCount:20,walkerShare:3,providerShare:2,sourceMode:'owner'});
  importTexts(state,batch.id,Array.from({length:10},(_,i)=>({body:i%2?'Wandelaars zoeken een slaapplek rond Nijmegen voor de Vierdaagse.':'Aanbieders kunnen een slaapplek aanbieden voor wandelaars.',audience:i%2?'walker':'provider',tags:['camping','wandelen']})));
  assert.equal(existsSync(walker.photo.originalPath),false);
  const result = await processBatchWithPrivateBank(state,batch.id,'owner',loader);
  const selected = result.posts.filter(post=>[walker.photo.id,provider.photo.id].includes(post.sourcePhotoId));
  assert.equal(new Set(selected.map(post=>post.audience)).size,2);
  assert.equal(new Set(selected.map(post=>post.sourcePhotoId)).size,2);
  assert.ok(selected.every(post=>post.status==='pending_review' && post.renderHash && !post.scheduledAt));
  assert.equal(state.publishLog.length,0);
  assert.equal(new Set(requested).size,2);
  assert.ok(batch.mediaIds.includes(walker.photo.id) && batch.mediaIds.includes(provider.photo.id));
  unlinkSync(walker.photo.originalPath);
  await loader(walker.photo);
  assert.equal(existsSync(walker.photo.originalPath),true);
  unlinkSync(walker.photo.originalPath);
  await assert.rejects(hydratePrivateBankPhoto(walker.photo,{root,enabled:true,request:async()=>[{...walker.object,payload:provider.object.payload}]}),/Bestandsidentiteit/);
  assert.equal(existsSync(walker.photo.originalPath),false);
});
