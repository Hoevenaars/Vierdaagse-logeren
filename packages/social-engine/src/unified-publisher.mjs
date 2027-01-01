import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import { validateUnifiedInstagram, UNIFIED_GRAPH_HOST, UNIFIED_GRAPH_VERSION } from './instagram-unified.mjs';
import { assertPublicationApproval, digest } from './publish-approval.mjs';
import { loadBrandConfig, platformEnabled } from './brand-config.mjs';
import { publicationLinks } from './utm.mjs';

const ORIGIN = loadBrandConfig().siteUrl.replace(/\/$/, '');
const ID = /^\d{1,40}$/;
const JOB = /^(?:instagram|instagram-story|facebook-story)-job:[a-zA-Z0-9-]{1,100}$/;
const ASSET = /^(?:instagram|instagram-story|facebook-story)-asset:[a-zA-Z0-9-]{1,100}:[0-9]{1,2}$/;
const TTL = 15 * 60;
const fail = message => { throw new Error(message); };
const iso = () => new Date().toISOString();
export function dashboardInfrastructureEnabled(env=process.env) {
  return env.VERCEL_ENV==='production' && env.SOCIAL_DASHBOARD_CONTROL==='1' && env.SOCIAL_DASHBOARD_LOCKDOWN==='0'
    && env.SOCIAL_LIVE_PUBLISH==='0' && env.SOCIAL_UNIFIED_LIVE==='0' && env.SOCIAL_PUBLISH_PAUSED==='1'
    && typeof env.SOCIAL_PUBLISH_MEDIA_KEY==='string' && env.SOCIAL_PUBLISH_MEDIA_KEY.length>=32
    && ID.test(env.SOCIAL_UNIFIED_ACCOUNT_ID||'') && Number.isFinite(Date.parse(env.SOCIAL_PUBLICATION_NOT_BEFORE))
    && Boolean(env.META_UNIFIED_ACCESS_TOKEN);
}
export function liveUnifiedEnabled(env = process.env) {
  return dashboardInfrastructureEnabled(env) || env.VERCEL_ENV === 'production' && env.SOCIAL_LIVE_PUBLISH === '1' && env.SOCIAL_UNIFIED_LIVE === '1'
    && env.SOCIAL_PUBLISH_PAUSED === '0' && typeof env.SOCIAL_PUBLISH_MEDIA_KEY === 'string' && env.SOCIAL_PUBLISH_MEDIA_KEY.length >= 32
    && ID.test(env.SOCIAL_UNIFIED_ACCOUNT_ID || '') && Number.isFinite(Date.parse(env.SOCIAL_PUBLICATION_NOT_BEFORE))
    && Boolean(env.META_UNIFIED_ACCESS_TOKEN);
}
function requireLive(env) {
  if (!liveUnifiedEnabled(env)) fail('Unified Login-publicatie is nog niet vrijgegeven.');
}
function signature(job, asset, exp, key) {
  return createHmac('sha256',key).update([job,asset,exp].join('\n')).digest('hex');
}
export function signedMediaUrl(job, asset, key, now = Date.now()) {
  if (!JOB.test(job) || !ASSET.test(asset) || key.length < 32) fail('Ongeldige media-identiteit.');
  const exp = Math.floor(now/1000)+TTL;
  const url = new URL('/api/social-publish-media/',ORIGIN);
  url.search = new URLSearchParams({job,asset,exp:String(exp),sig:signature(job,asset,exp,key)}).toString();
  return url.href;
}
export function validMediaSignature({job,asset,exp,sig},key,now = Date.now()) {
  if (typeof job !== 'string' || typeof asset !== 'string' || typeof exp !== 'string' || typeof sig !== 'string' || typeof key !== 'string' || key.length < 32 || !JOB.test(job) || !ASSET.test(asset) || !/^\d{1,12}$/.test(exp) || !/^[a-f0-9]{64}$/.test(sig)) return false;
  const t = Math.floor(now/1000), e = Number(exp);
  if (e <= t || e > t+TTL) return false;
  return timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(signature(job,asset,e,key),'hex'));
}
export async function toJpeg(bytes) {
  const {default:sharp} = await import('sharp');
  const img = sharp(bytes,{limitInputPixels: 25000000}).rotate();
  const data = await img.metadata();
  if (!data.width || !data.height || data.width/data.height < 0.8 || data.width/data.height > 1.91) fail('Instagram-afmetingen ongeldig.');
  const jpeg = await img.resize({width:1080,withoutEnlargement:false}).flatten({background:'#ffffff'}).toColourspace('srgb').jpeg({quality:90}).toBuffer();
  if (jpeg.length > 8*1024*1024) fail('Instagram JPEG groter dan 8 MB.');
  return jpeg;
}

export function createGraphClient(token, fetchImpl = fetch) {
  async function call(path, body) {
    if (!/^\d{1,40}(?:\/(?:media|media_publish|content_publishing_limit))?$/.test(path.split('?')[0])) fail('Ongeldig Meta-object.');
    let response, result;
    try {
      response = await fetchImpl(UNIFIED_GRAPH_HOST+'/'+UNIFIED_GRAPH_VERSION+'/'+path,{
        method: body ? 'POST' : 'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},
        ...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(10000),cache:'no-store',
      });
      result = await response.json();
    } catch { fail('Meta-verzoek mislukt.'); }
    if (!response.ok || result?.error) fail('Meta heeft het verzoek geweigerd.');
    return result;
  }
  async function create(account, body) {
    const result = await call(account+'/media', body);
    if (!ID.test(result?.id || '')) fail('Meta-container-ID ontbreekt.');
    return result.id;
  }
  return {
    create,
    async quota(account) {
      const result = await call(account+'/content_publishing_limit?fields=quota_usage,config');
      const q = result?.data?.[0];
      if (!Number.isInteger(q?.quota_usage) || !Number.isInteger(q?.config?.quota_total) || q.quota_usage >= q.config.quota_total) fail('Meta-publicatiequotum niet beschikbaar of bereikt.');
    },
    async ready(id) {
      const result = await call(id+'?fields=status_code');
      return result?.status_code;
    },
    async publish(account, container) {
      const result = await call(account+'/media_publish',{creation_id:container});
      if (!ID.test(result?.id || '')) fail('Meta-publicatieresultaat onzeker.');
      return result.id;
    },
  };
}

async function waitReady(graph,id,sleep,checkBudget) {
  for (let i=0;i<5;i++) {
    checkBudget();
    const state = await graph.ready(id);
    if (state === 'FINISHED') return;
    if (state !== 'IN_PROGRESS') fail('Meta-container niet publiceerbaar.');
    if (i<4) await sleep(2000);
  }
  fail('Meta-container nog niet gereed.');
}
function markPublished(state,post,job) {
  post.status='published';
  post.updatedAt=iso();
  if (!state.publishLog.some(x=>x.postId===post.id)) {
    const links=publicationLinks(post,'instagram');
    state.publishLog.unshift({id:randomUUID(),postId:post.id,brandId:post.brandId,mode:'live',live:true,actor:'instagram-worker',at:iso(),instagram:loadBrandConfig().platforms.instagram.username,externalMediaId:job.mediaId,containerId:job.containerId,calls:[],simulatedIds:[],landingUrl:links.landingUrl,bioUrl:links.bioUrl,captionLinks:links.captionLinks,taggedCaption:links.taggedCaption,utm:{source:'instagram',medium:'social',campaign:loadBrandConfig().utmCampaign,content:post.id}});
    post.history.push({at:iso(),actor:'instagram-worker',action:'published'});
  }
}

// Called under the same cross-instance DB lock as review/edit/scheduling.
// One immutable job ID per post, including after edits/retries.
export async function runUnifiedDue(state,{db,env=process.env,now=new Date(),fetchImpl=fetch,encode=toJpeg,sleep=ms=>new Promise(r=>setTimeout(r,ms)),currentSources,accountCheck=validateUnifiedInstagram,graphFactory=createGraphClient,allowPost=()=>true,policyCheck=async()=>{},allowFuture=false,allowAutomatic=false}={}) {
  const deadline=Date.now()+70000;
  const checkBudget=()=>{if(Date.now()>deadline) fail('Publicatietijdslimiet bereikt.');};
  requireLive(env); await policyCheck();
  if (!platformEnabled('instagram','feed')) fail('Instagram-feed is voor dit merk uitgeschakeld.');
  if (!db || !(currentSources instanceof Map)) fail('Duurzame opslag en actuele bronnen zijn vereist.');
  const verified=await accountCheck({env,fetchImpl});
  if (!verified.connected || verified.userId!==env.SOCIAL_UNIFIED_ACCOUNT_ID) fail('Instagram-doelaccount niet geverifieerd.');
  const graph=graphFactory(env.META_UNIFIED_ACCESS_TOKEN,fetchImpl);
  const due=state.posts.filter(p=>p.status==='scheduled' && p.platforms?.includes('instagram') && Number.isFinite(Date.parse(p.scheduledAt)) && (allowFuture || Date.parse(p.scheduledAt)<=now.getTime()) && allowPost(p)).sort((a,b)=>a.scheduledAt.localeCompare(b.scheduledAt));
  const results=[];
  // Bound work per invocation; the scheduler picks the next due job.
  for (const post of due) {
    const jobId='instagram-job:'+post.id;
    if (!JOB.test(jobId)) {results.push({postId:post.id,status:'blocked'}); continue;}
    let job=await db.get(jobId);
    if (job?.status==='published' && job.accountId===verified.userId && job.approval===post.instagramApproval?.hash && ID.test(job.mediaId)) {
      markPublished(state,post,job); results.push({postId:post.id,status:'published',mediaId:job.mediaId}); break;
    }
    if (job || state.publishLog.some(x=>x.postId===post.id)) {results.push({postId:post.id,status:job?.status||'blocked'});continue;}
    if (Date.parse(post.scheduledAt)<Date.parse(env.SOCIAL_PUBLICATION_NOT_BEFORE) || !Number.isFinite(Date.parse(post.instagramApproval?.at)) || Date.parse(post.instagramApproval?.at)<Date.parse(env.SOCIAL_PUBLICATION_NOT_BEFORE)) {results.push({postId:post.id,status:'blocked',reason:'Nieuwe goedkeuring en planning vereist.'});continue;}
    let snapshot, renders;
    try {
      renders=new Map();
      for (const path of (post.format==='carousel'?(post.slides||[]).map(s=>s.renderPath):[post.renderPath])) {
        if(typeof path!=='string') fail('Render ontbreekt.');
        const name=basename(path); renders.set(name,await db.getRender(name));
      }
      snapshot=assertPublicationApproval(state,post,path=>renders.get(basename(path)),currentSources,{allowAutomatic});
    } catch {results.push({postId:post.id,status:'blocked',reason:'Goedkeuring, render, bron of rechten ongeldig.'});continue;}
    job={owner:randomUUID(),postId:post.id,accountId:verified.userId,approval:post.instagramApproval.hash,status:'preparing',assets:[],createdAt:iso()};
    if (!await db.insert(jobId,job)) {results.push({postId:post.id,status:'claimed'});continue;}
    let publicationAttempted=false;
    try {
      checkBudget();
      await graph.quota(verified.userId);
      for (const [i,render] of snapshot.renders.entries()) {
        checkBudget();
        const bytes=await encode(renders.get(render.name));
        const id='instagram-asset:'+post.id+':'+i;
        await db.putAsset(id,bytes);
        const stored=await db.getAsset(id);
        if (!stored || digest(stored)!==digest(bytes)) fail('Publicatiemedia niet duurzaam opgeslagen.');
        job.assets.push({id,hash:digest(bytes)});
      }
      job.status='processing'; await db.saveJob(jobId,job);
      const urls=job.assets.map(a=>signedMediaUrl(jobId,a.id,env.SOCIAL_PUBLISH_MEDIA_KEY));
      let container;
      if (snapshot.format==='carousel') {
        const children=[];
        for (const url of urls) {
          checkBudget(); requireLive(env); await policyCheck();
          const child=await graph.create(verified.userId,{image_url:url,is_carousel_item:true});
          children.push(child); job.children=children; await db.saveJob(jobId,job);
          await waitReady(graph,child,sleep,checkBudget);
        }
        checkBudget(); requireLive(env); await policyCheck();
        container=await graph.create(verified.userId,{media_type:'CAROUSEL',children:children.join(','),caption:snapshot.caption});
      } else {
        checkBudget(); requireLive(env); await policyCheck();
        container=await graph.create(verified.userId,{image_url:urls[0],caption:snapshot.caption});
      }
      job.containerId=container; await db.saveJob(jobId,job);
      await waitReady(graph,container,sleep,checkBudget);
      // Recheck policy and activation before the irreversible call. A durable
      // publishing marker is written BEFORE sending it. Never replay it.
      assertPublicationApproval(state,post,path=>renders.get(basename(path)),currentSources,{allowAutomatic});
      checkBudget(); requireLive(env); await policyCheck();
      job.status='publishing'; await db.saveJob(jobId,job);
      await policyCheck();
      publicationAttempted=true;
      const mediaId=await graph.publish(verified.userId,container);
      job.status='published';job.mediaId=mediaId;job.publishedAt=iso();
      await db.saveJob(jobId,job);
      markPublished(state,post,job);results.push({postId:post.id,status:'published',mediaId});
    } catch {
      job.status=publicationAttempted?'requires_reconciliation':'failed_pre_publish';
      // If the persistence itself fails, the durable publishing marker still
      // prevents another attempt. Do not retry the irreversible Meta call.
      await db.saveJob(jobId,job);
      results.push({postId:post.id,status:job.status});
    }
    break; // At most one new container/publication attempt per invocation.
  }
  for (const result of results) {
    const post=state.posts.find(p=>p.id===result.postId);
    if(post) post.instagramPublication={status:result.status,reason:result.reason||null,mediaId:result.mediaId||null,checkedAt:iso()};
  }
  return results;
}
