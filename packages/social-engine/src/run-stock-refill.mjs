import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createPublishDb } from './publish-db.mjs';
import { dashboardInfrastructureEnabled } from './unified-publisher.mjs';
import { remoteStoreEnabled,hydratePrivateBankPhoto,persistRemoteStore } from './remote-store.mjs';
import { updateState } from './store.mjs';
import { inventoryWebsiteContent } from './content-library.mjs';
import { createBatch,processBatchWithPrivateBank } from './batch.mjs';
import { settingsId,machineSettings,amsterdamTime } from './machine-settings.mjs';
import { loadBrandConfig } from './brand-config.mjs';
import { stockRenderNames } from './automatic-stock.mjs';
import { createAutomaticApproval,digest } from './publish-approval.mjs';
import { refillTarget,refillPlan,usableStock,REFILL_ACTOR } from './stock-refill-plan.mjs';

// This worker never calls Meta or sends a public post. Only the existing daily
// Instagram worker does that. All newly generated images are persisted first.
export async function generateRefill(state,{db,settings,currentSources,now,stock,loadPhoto=hydratePrivateBankPhoto,generate=processBatchWithPrivateBank,readRender=readFileSync,policyCheck=async()=>{}}){
  const plan=refillPlan(state,settings,stock,now);
  if(!plan.count)return {status:'sufficient',stock:stock.length,target:plan.target,generated:0,state:null};
  if(settings.sourceMode==='owner')return {status:'needs_attention',reason:'Geen automatische websitebron toegestaan.',stock:stock.length,target:plan.target,generated:0,state:null};
  const work=structuredClone(state);
  const batch=createBatch(work,plan.batch,REFILL_ACTOR);
  await policyCheck();
  await generate(work,batch.id,REFILL_ACTOR,loadPhoto);
  const valid=[];
  for(const post of work.posts.filter(p=>p.batchId===batch.id&&p.status==='pending_review')){
    const names=stockRenderNames(work,post,currentSources);
    if(!names||names.some(n=>!n.startsWith(batch.id+'-')))continue;
    const proposed=structuredClone(post);
    for(const slide of proposed.slides||[])slide.reviewStatus='approved';
    const paths=proposed.format==='carousel'?proposed.slides.map(s=>s.renderPath):[proposed.renderPath];
    try{
      const renders=new Map(paths.map(path=>[path,readRender(path)]));
      createAutomaticApproval(work,proposed,path=>renders.get(path),currentSources,now);
      await policyCheck();
      // Immutable render names; idempotent write, followed by byte verification.
      for(const path of paths){
        const name=basename(path),bytes=renders.get(path);
        await db.putRender(name,bytes);
        const remote=await db.getRender(name);
        if(digest(bytes)!==digest(remote))throw Error('Duurzame render wijkt af.');
      }
      valid.push(post.id);
    }catch{ /* No state row for invalid or incompletely stored media. */ }
  }
  if(!valid.length)return {status:'needs_attention',reason:'Geen nieuwe posts door de kwaliteits- en opslagcontrole.',stock:stock.length,target:plan.target,generated:0,state:null};
  const keep=new Set(valid);
  const attempted=new Set(work.posts.filter(p=>p.batchId===batch.id).map(p=>p.id));
  work.posts=work.posts.filter(p=>p.batchId!==batch.id||keep.has(p.id));
  work.sourceUsage=(work.sourceUsage||[]).filter(row=>!attempted.has(row.postId)||keep.has(row.postId));
  batch.postIds=valid;
  batch.status='ready_for_review';
  if(valid.length<plan.count)batch.missing=[...(batch.missing||[]),'Automatisch aangevuld: '+valid.length+' van '+plan.count+' posts door de controles.'];
  return {status:'refilled',stock:stock.length+valid.length,target:plan.target,generated:valid.length,batchId:batch.id,state:work};
}

async function notifyOwner(result,env=process.env,fetchImpl=fetch){
  const to=env.OWNER_EMAIL,key=env.RESEND_API_KEY;
  if(!to||!key)return false;
  try{
    const brand=loadBrandConfig();
    const from=brand.contactEmail?brand.brandName+' <'+brand.contactEmail+'>':brand.brandName;
    const studio=(brand.siteUrl||'').replace(/\/$/,'')+(brand.studioPath||'/studio/');
    const r=await fetchImpl('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],subject:brand.brandName+' – lage socialmediavoorraad',text:'De automatische voorraadcontrole heeft nog '+result.stock+' publiceerbare posts gevonden. Er konden onvoldoende nieuwe posts worden gemaakt. Reden: '+(result.reason||'Voorraad laag na aanvulling.')+'. Controleer indien nodig '+studio+'. De publicatiemachine blijft werken met geldige voorraad.'}),signal:AbortSignal.timeout(10000),redirect:'error'});
    return r.ok;
  }catch{return false;}
}
export async function runStockRefill(){
  if(!dashboardInfrastructureEnabled()||!remoteStoreEnabled())return {status:'disabled'};
  const db=createPublishDb(),SETTINGS_ID=settingsId(),initial=machineSettings(await db.get(SETTINGS_ID));
  if(initial.mode!=='automatic')return {status:'disabled'};
  const currentSources=new Map(inventoryWebsiteContent().map(s=>[s.sourceId,s.contentHash]));
  const result=await updateState(async state=>{
    const settings=machineSettings(await db.get(SETTINGS_ID)),now=new Date();
    if(settings.mode!=='automatic'||settings.owner!==initial.owner)return {status:'disabled'};
    const day=amsterdamTime(now).day,jobId='instagram:stock-refill:'+day;
    if(await db.get(jobId))return {status:'already_checked',day};
    const job={owner:randomUUID(),status:'started',day,startedAt:now.toISOString()};
    if(!await db.insert(jobId,job))return {status:'already_checked',day};
    const policyCheck=async()=>{
      const latest=machineSettings(await db.get(SETTINGS_ID));
      if(latest.mode!=='automatic'||latest.owner!==settings.owner)throw Error('Machine gepauzeerd of instellingen gewijzigd.');
    };
    let stock=null,report;
    try{
      stock=await usableStock(state,currentSources,db);
      const generated=await generateRefill(state,{db,settings,currentSources,now,stock,policyCheck});
      await policyCheck();
      const {state:work,...summary}=generated;
      if(work)Object.assign(state,work);
      report={...summary,day,checkedAt:new Date().toISOString()};
      state.stockRefill=report;
      // Save state before acknowledging the durable day record.
      await persistRemoteStore(state,{stateOnly:true});
      await db.saveJob(jobId,{...job,...report,finishedAt:new Date().toISOString()});
    }catch{
      let paused=false;
      try{const latest=machineSettings(await db.get(SETTINGS_ID));paused=latest.mode!=='automatic'||latest.owner!==settings.owner;}catch{}
      report={status:paused?'disabled':'needs_attention',stock:stock?.length??null,target:refillTarget(settings),generated:0,day,checkedAt:new Date().toISOString(),reason:paused?'Voorraadaanvulling gepauzeerd of instellingen gewijzigd.':'Voorraadcontrole of generatie tijdelijk mislukt; volgende geplande controle probeert opnieuw.'};
      // If state storage itself failed, the durable started marker still prevents
      // an accidental second batch for the same day.
      try{await db.saveJob(jobId,{...job,...report,finishedAt:new Date().toISOString()});}catch{}
      state.stockRefill=report;
    }
    return report;
  },undefined,{stateOnly:true});
  // At most one alert per day; routine successful refills are silent.
  if(result.status==='needs_attention'&&Number.isInteger(result.stock)&&result.stock<=3){
    const sent=await notifyOwner(result);
    if(!sent)console.error('Automatische voorraadwaarschuwing kon niet worden verzonden.');
  }
  return result;
}
