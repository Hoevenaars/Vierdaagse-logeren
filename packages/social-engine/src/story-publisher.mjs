import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { missingGlyphs } from './font-glyphs.mjs';
import { assertPublicationApproval, digest } from './publish-approval.mjs';
import { createGraphClient, signedMediaUrl, dashboardInfrastructureEnabled } from './unified-publisher.mjs';
import { validateUnifiedInstagram, UNIFIED_GRAPH_HOST, UNIFIED_GRAPH_VERSION } from './instagram-unified.mjs';
import { amsterdamTime } from './machine-settings.mjs';
import { loadBrandConfig, platformEnabled } from './brand-config.mjs';
import { publicationLinks } from './utm.mjs';

const ID=/^\d{1,40}$/;
const POST=/^[a-zA-Z0-9-]{1,100}$/;
const channels=['instagram','facebook'];
const fail=()=>{throw Error('Story-publicatie niet beschikbaar.');};
const xml=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));

export function storyAccount(channel,env=process.env) {
  if(!platformEnabled(channel,'stories',env))return null;
  if(channel==='instagram')return ID.test(env.SOCIAL_UNIFIED_ACCOUNT_ID||'')?env.SOCIAL_UNIFIED_ACCOUNT_ID:null;
  if(channel==='facebook')return ID.test(env.SOCIAL_FACEBOOK_PAGE_ID||'')&&env.META_FACEBOOK_PAGE_ACCESS_TOKEN?env.SOCIAL_FACEBOOK_PAGE_ID:null;
  return null;
}
const STORY_FONT=fileURLToPath(new URL('../fonts/Inter-SemiBold.ttf',import.meta.url));
const STORY_CREDIT_FONT=fileURLToPath(new URL('../fonts/Inter-Regular.ttf',import.meta.url));

async function storyText(sharp,text,size,top,{credit=false}={}) {
  const fontfile=credit?STORY_CREDIT_FONT:STORY_FONT;
  const clean=String(text).normalize('NFC').trim();
  if(!clean||missingGlyphs(clean,fontfile).length)fail();
  // Use bundled fonts explicitly; SVG text with a system-family fallback
  // produced missing-glyph boxes in the serverless runtime.
  const {data,info}=await sharp({text:{
    text:'<span foreground="#ffffff">'+xml(clean)+'</span>',
    font:credit?'Inter '+size:'Inter Semi-Bold '+size,
    fontfile,rgba:true,dpi:72
  }}).png().toBuffer({resolveWithObject:true});
  if(info.width>960||info.height>size+8||!info.width||!info.height)fail();
  return {input:data,left:Math.floor((1080-info.width)/2),top};
}
export async function storyJpeg(bytes,attribution=[]) {
  const {default:sharp}=await import('sharp');
  // Full original render is preserved (no cropped text or branding).
  const art=await sharp(bytes,{limitInputPixels:25000000}).rotate().resize(1000,1060,{fit:'inside'}).flatten({background:'#ffffff'}).png().toBuffer({resolveWithObject:true});
  // Required attribution must be legible in the Story itself, not just feed caption.
  const lines=attribution.flatMap(s=>String(s).match(/.{1,55}(?:\s|$)|.{1,55}/g)||[]).map(s=>s.trim()).filter(Boolean);
  if(lines.length>5)fail();
  const brand=loadBrandConfig();
  const layers=[
    {input:art.data,left:Math.floor((1080-art.info.width)/2),top:Math.floor(940-art.info.height/2)},
    await storyText(sharp,brand.storyHeadline,38,312),
    await storyText(sharp,brand.displayDomain,40,1490)
  ];
  for(let i=0;i<lines.length;i++)layers.push(await storyText(sharp,lines[i],24,1556+i*30,{credit:true}));
  const output=await sharp({create:{width:1080,height:1920,channels:3,background:'#183e30'}}).composite(layers).jpeg({quality:88}).toBuffer();
  if(output.length>8*1024*1024)fail();
  return output;
}
export function facebookStoryGraph(token,fetchImpl=fetch) {
  async function call(path,body) {
    if(!/^(?:me\?fields=id|\d{1,40}\/(?:photos|photo_stories))$/.test(path))fail();
    const res=await fetchImpl(UNIFIED_GRAPH_HOST+'/'+UNIFIED_GRAPH_VERSION+'/'+path,{
      method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)
    });
    const data=await res.json();
    if(!res.ok||data?.error)fail();
    return data;
  }
  return {
    async verify(page){const me=await call('me?fields=id');if(me.id!==page)fail();},
    async prepare(page,url){const result=await call(page+'/photos',{url,published:false});if(!ID.test(result?.id||''))fail();return result.id;},
    async publish(page,photo){const result=await call(page+'/photo_stories',{photo_id:photo});if(result?.success!==true||!/^\d{1,40}(?:_\d{1,40})?$/.test(result?.post_id||''))fail();return result.post_id;}
  };
}
async function storySnapshot(state,post,db,currentSources) {
  const renders=new Map();
  for(const path of (post.format==='carousel'?(post.slides||[]).map(s=>s.renderPath):[post.renderPath])){
    const name=basename(path);renders.set(name,await db.getRender(name));
  }
  const snapshot=assertPublicationApproval(state,{...post,status:'scheduled'},path=>renders.get(basename(path)),currentSources,{allowAutomatic:true});
  // Include all rights notices to preserve even multi-image attribution requirements.
  const attribution=[...new Set(snapshot.rights.map(r=>state.media.find(m=>m.id===r.id)?.rightsAudit).filter(a=>a?.attributionRequired).map(a=>a.attributionText))];
  return {bytes:renders.get(snapshot.renders[0].name),attribution};
}
function report(post,channel,job,status=job?.status) {
  post.storyPublication??={};
  const links=publicationLinks(post,channel);
  const result={status,mediaId:job?.mediaId||null,attempts:job?.attempts||0,checkedAt:new Date().toISOString(),storyUrl:links.storyUrl,landingUrl:links.landingUrl};
  post.storyPublication[channel]=result;
  return {postId:post.id,channel,...result};
}
// Only a confirmed automatic same-day feed publication is eligible. Each platform
// owns an independent durable job, under the existing cross-instance Studio lock.
export async function runDailyStories(state,{db,env=process.env,now=new Date(),currentSources,policyCheck=async()=>{},fetchImpl=fetch,encode=storyJpeg,accountCheck=validateUnifiedInstagram,igGraphFactory=createGraphClient,fbGraphFactory=facebookStoryGraph,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}) {
  if(!dashboardInfrastructureEnabled(env)||env.SOCIAL_STORIES_PAUSED==='1')return [];
  const day=amsterdamTime(now).day;
  const entry=(state.publishLog||[]).find(l=>l.live===true&&l.instagram===loadBrandConfig().platforms.instagram.username&&Number.isFinite(Date.parse(l.at))&&amsterdamTime(new Date(l.at)).day===day&&Date.parse(l.at)>=Date.parse(env.SOCIAL_PUBLICATION_NOT_BEFORE));
  const post=state.posts.find(p=>p.id===entry?.postId);
  if(!post||post.status!=='published'||post.instagramApproval?.actor!=='automatic-policy'||!POST.test(post.id))return [];
  const feedJob=await db.get('instagram-job:'+post.id);
  if(feedJob?.status!=='published'||feedJob.mediaId!==entry.externalMediaId||feedJob.approval!==post.instagramApproval.hash||feedJob.accountId!==env.SOCIAL_UNIFIED_ACCOUNT_ID)return [];
  const results=[];
  for(const channel of channels){
    const accountId=storyAccount(channel,env);
    if(!accountId){results.push(report(post,channel,null,'not_configured'));continue;}
    const jobId=channel+'-story-job:'+post.id,assetId=channel+'-story-asset:'+post.id+':1';
    let job=await db.get(jobId);
    if(job&&(job.accountId!==accountId||job.approval!==feedJob.approval)){results.push(report(post,channel,job,'blocked'));continue;}
    if(job&&(!['failed_pre_publish','preparing','processing'].includes(job.status)||job.attempts>=3)){results.push(report(post,channel,job));continue;}
    // At most one new network attempt per invocation; the next cron handles the other channel.
    if(results.some(r=>r.attempted))continue;
    let attempted=false,irreversible=false;
    try{
      await policyCheck();
      const art=await storySnapshot(state,post,db,currentSources);
      const graph=channel==='instagram'?igGraphFactory(env.META_UNIFIED_ACCESS_TOKEN,fetchImpl):fbGraphFactory(env.META_FACEBOOK_PAGE_ACCESS_TOKEN,fetchImpl);
      if(channel==='instagram'){
        const verified=await accountCheck({env,fetchImpl});
        if(!verified.connected||verified.userId!==accountId)fail();
      }else await graph.verify(accountId);
      if(!job){job={owner:randomUUID(),postId:post.id,accountId,approval:feedJob.approval,status:'preparing',attempts:0,assets:[]};if(!await db.insert(jobId,job))continue;}
      job.attempts++;job.status='preparing';await db.saveJob(jobId,job);
      attempted=true;
      if(channel==='instagram')await graph.quota(accountId);
      // Reuse an immutable v2 asset if interrupted. Slot 0 used the old SVG text renderer.
      let bytes=await db.getAsset(assetId);
      if(!bytes){bytes=await encode(art.bytes,art.attribution);await db.putAsset(assetId,bytes);}
      const stored=await db.getAsset(assetId);
      if(!stored||digest(stored)!==digest(bytes))fail();
      job.assets=[{id:assetId,hash:digest(bytes)}];job.status='processing';await db.saveJob(jobId,job);
      const url=signedMediaUrl(jobId,assetId,env.SOCIAL_PUBLISH_MEDIA_KEY);
      await policyCheck();
      const container=channel==='instagram'?await graph.create(accountId,{media_type:'STORIES',image_url:url}):await graph.prepare(accountId,url);
      job.containerId=container;await db.saveJob(jobId,job);
      if(channel==='instagram'){
        let ready=false;
        for(let i=0;i<5;i++){const status=await graph.ready(container);if(status==='FINISHED'){ready=true;break;}if(status!=='IN_PROGRESS')fail();if(i<4)await sleep(2000);}
        if(!ready)fail();
      }
      await policyCheck();
      job.status='publishing';await db.saveJob(jobId,job);
      await policyCheck();
      // A timeout after this marker is ambiguous. Never replay a public write.
      irreversible=true;
      const id=await graph.publish(accountId,container);
      job.status='published';job.mediaId=id;job.publishedAt=new Date().toISOString();await db.saveJob(jobId,job);
    }catch{
      if(job){job.status=irreversible?'requires_reconciliation':'failed_pre_publish';await db.saveJob(jobId,job);}
      else{results.push(report(post,channel,null,'blocked'));continue;}
    }
    results.push({...report(post,channel,job),attempted});
  }
  return results;
}

export async function alertStoryFailures(results,{db,env=process.env,fetchImpl=fetch}={}) {
  if(!env.OWNER_EMAIL||!env.RESEND_API_KEY)return;
  for(const result of results){
    if(!['blocked','requires_reconciliation','publishing'].includes(result.status)&&!(result.status==='failed_pre_publish'&&result.attempts>=3))continue;
    const jobId='story-alert:'+result.channel+':'+result.postId;
    try{
      if(!await db.insert(jobId,{owner:randomUUID(),status:'started'}))continue;
      const brand=loadBrandConfig();
      const from=brand.contactEmail?brand.brandName+' <'+brand.contactEmail+'>':brand.brandName;
      const studio=(brand.siteUrl||'').replace(/\/$/,'')+(brand.studioPath||'/studio/');
      const response=await fetchImpl('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from,to:[env.OWNER_EMAIL],subject:brand.brandName+' – Story vraagt aandacht',text:'De automatische '+result.channel+' Story vraagt aandacht ('+result.status+'). De feed en andere platformen blijven onafhankelijk werken. Er wordt geen onzekere publicatie herhaald. Zie '+studio+'.'}),redirect:'error',signal:AbortSignal.timeout(10000)});
      if(!response.ok)console.error('Story-waarschuwing kon niet worden verzonden.');
    }catch{console.error('Story-waarschuwing kon niet worden verzonden.');}
  }
}
