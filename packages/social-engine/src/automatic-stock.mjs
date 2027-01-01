import { basename } from 'node:path';
import { amsterdamTime } from './machine-settings.mjs';
import { AUTOMATIC_ACTOR, createAutomaticApproval } from './publish-approval.mjs';
import { assessPhotoRights } from './rights.mjs';
import { socialCaption, stripSfeerbeeldFooter, withEditorialCopy } from './social-editorial.mjs';
import { loadBrandConfig } from './brand-config.mjs';

const stockStatuses=new Set(['pending_review','approved']);
const sourceWarnings=new Set([
  'Commerciële of tijdsgevoelige claim weggelaten; controleer de bron.',
  'Tijdsgevoelige datum of periode; controleer actualiteit.',
]);
const instagramStock=p=>p.brandId===loadBrandConfig().brandId && p.batchId && p.platforms?.length===1 && p.platforms[0]==='instagram';
const liveLog=(state,p)=>(state.publishLog||[]).some(entry=>entry.postId===p.id);
function cleanCaption(post,now) {
  const clean=stripSfeerbeeldFooter(post.caption);
  if(clean===post.caption)return false;
  post.caption=clean;
  post.contentVersion++;
  post.approvedContentVersion=null;
  post.approvedRenderHash=null;
  post.instagramApproval=null;
  post.history.push({at:now.toISOString(),actor:AUTOMATIC_ACTOR,action:'legacy_caption_footer_removed',contentVersion:post.contentVersion});
  post.updatedAt=now.toISOString();
  return true;
}
export async function normalizeStockCaptions(state,db,now=new Date()) {
  // Never alter published, rejected or claimed jobs or the associated audit trail.
  const posts=state.posts.filter(p=>instagramStock(p)&&stockStatuses.has(p.status)&&!p.instagramPublication&&!liveLog(state,p)&&Number.isInteger(p.contentVersion)&&stripSfeerbeeldFooter(p.caption)!==p.caption);
  const claimed=await Promise.all(posts.map(post=>db.get('instagram-job:'+post.id)));
  for (const [i,post] of posts.entries()) {
    if(claimed[i])continue;
    if(cleanCaption(post,now)){
      post.status='pending_review';post.scheduledAt=null;
    }
  }
}
export function allowedWarnings(state,post,currentSources) {
  if(!post.warnings?.length)return true;
  if(!post.warnings.every(w=>sourceWarnings.has(w)))return false;
  // These two warnings describe source text, not the curated public copy. Only
  // automatically accept exact editorial copy backed by current website hashes.
  const topic=withEditorialCopy({id:post.topicId});
  if(!topic.captionBody||!topic.captionCta)return false;
  const photo=state.media.find(m=>m.id===post.sourcePhotoId);
  if(post.caption!==socialCaption(topic,photo))return false;
  return post.sources?.length>0 && post.sources.every(s=>s.type==='website'&&s.contentHash&&currentSources.get(s.sourceId)===s.contentHash);
}
export async function prepareNextAutomatic(state,{db,currentSources,now=new Date()}){
  const day=amsterdamTime(now).day;
  const due=state.posts.filter(p=>instagramStock(p)&&p.status==='scheduled'&&Number.isFinite(Date.parse(p.scheduledAt))&&Date.parse(p.scheduledAt)<=now.getTime()&&amsterdamTime(new Date(p.scheduledAt)).day===day);
  // A started job owns its day, even after an uncertain Meta result. Existing
  // durable successful jobs are reconciled by the publisher, never replayed.
  for(const post of due) if(await db.get('instagram-job:'+post.id))return post.id;
  const stock=state.posts.filter(p=>instagramStock(p)&&stockStatuses.has(p.status)&&!p.instagramPublication);
  stock.sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
  for(const post of [...due,...stock]){
    if(liveLog(state,post)||await db.get('instagram-job:'+post.id))continue;
    try {
      const proposed=structuredClone(post);
      if(!Number.isInteger(proposed.contentVersion)||!Array.isArray(proposed.history))continue;
      cleanCaption(proposed,now);
      if(!allowedWarnings(state,proposed,currentSources))continue;
      for(const slide of proposed.slides||[]){
        if(slide.visualGate?.ok!==true)throw Error('Slide kwaliteitscontrole mislukt.');
        if(slide.reviewStatus!=='approved'){
          slide.reviewStatus='approved';
          proposed.history.push({at:now.toISOString(),actor:AUTOMATIC_ACTOR,action:'slide_approved',slide:slide.index});
        }
      }
      const renders=new Map();
      for(const path of (proposed.format==='carousel'?(proposed.slides||[]).map(s=>s.renderPath):[proposed.renderPath])){
        if(typeof path!=='string')throw Error('Render ontbreekt.');
        const bytes=await db.getRender(basename(path));renders.set(path,bytes);
      }
      const stamp=now.toISOString();
      proposed.instagramApproval=createAutomaticApproval(state,proposed,path=>renders.get(path),currentSources,now);
      proposed.approvedContentVersion=proposed.contentVersion;
      proposed.approvedRenderHash=proposed.renderHash;
      proposed.status='scheduled';proposed.scheduledAt=stamp;proposed.updatedAt=stamp;
      proposed.history.push({at:stamp,actor:AUTOMATIC_ACTOR,action:'approved',comment:'Automatische kwaliteits-, bron- en rechtencontrole'});
      proposed.history.push({at:stamp,actor:AUTOMATIC_ACTOR,action:'scheduled',scheduledAt:stamp});
      Object.assign(post,proposed);
      state.approvalLog.unshift({user:AUTOMATIC_ACTOR,at:stamp,contentVersion:post.contentVersion,batchId:post.batchId,action:'approved',postId:post.id});
      return post.id;
    } catch { /* Invalid stock is never automatically sent; try the next item. */ }
  }
  return null;
}

/** Cheap preflight for counting usable stock; the publisher still verifies exact bytes. */
export function stockRenderNames(state,post,currentSources){
  if(!instagramStock(post)||!['pending_review','approved','scheduled'].includes(post.status)||post.instagramPublication||liveLog(state,post)||!Number.isInteger(post.contentVersion)||post.visualGate?.ok!==true||post.contentGate?.ok!==true||post.staleSource||!['photo','graphic','carousel'].includes(post.format))return null;
  if(typeof post.caption!=='string'||!post.caption.trim()||post.caption.length>2200||!post.sources?.length||!allowedWarnings(state,post,currentSources))return null;
  if(post.sources.some(s=>s.type==='website'&&(!s.contentHash||currentSources.get(s.sourceId)!==s.contentHash)))return null;
  const ids=new Set([...(post.media||[]),...(post.sourcePhotoId?[post.sourcePhotoId]:[]),...(post.slides||[]).flatMap(s=>[...(s.media||[]),...(s.sourcePhotoId?[s.sourcePhotoId]:[])])]);
  if(post.format==='photo'&&!post.sourcePhotoId)return null;
  for(const id of ids){
    const photo=state.media.find(m=>m.id===id);
    if(!photo||!photo.hash||!assessPhotoRights(photo).ok||photo.rightsAudit?.license==='owner-fixture'||(photo.rightsAudit.attributionRequired&&!post.caption.includes(photo.rightsAudit.attributionText)))return null;
  }
  const slides=post.format==='carousel'?post.slides:[{renderPath:post.renderPath,visualGate:post.visualGate}];
  if(!Array.isArray(slides)||(post.format==='carousel'?(slides.length<2||slides.length>5):slides.length!==1))return null;
  if(slides.some((s,i)=>s.visualGate?.ok!==true||typeof s.renderPath!=='string'||!/^[-a-zA-Z0-9._]+\.png$/.test(basename(s.renderPath))||basename(s.renderPath).includes('..')||(post.format==='carousel'&&s.index!==i)))return null;
  return slides.map(s=>basename(s.renderPath));
}
