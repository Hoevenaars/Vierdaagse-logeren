import { amsterdamTime } from './machine-settings.mjs';
import { stockRenderNames } from './automatic-stock.mjs';
export const REFILL_BATCH_MAX=2;
export const REFILL_ACTOR='automatic-stock';
export const refillTarget=settings=>Math.max(3,settings.postsPerWeek*2);
export async function usableStock(state,currentSources,db){
  const candidates=state.posts.map(post=>({post,names:stockRenderNames(state,post,currentSources)})).filter(x=>x.names);
  const names=await db.availableRenderNames(candidates.flatMap(x=>x.names));
  return candidates.filter(x=>x.names.every(n=>names.has(n))).map(x=>x.post);
}
function chooseMix(keys,proportions,existing,amount){
  const counts=Object.fromEntries(keys.map(k=>[k,existing.filter(x=>x===k).length]));
  const planned=Object.fromEntries(keys.map(k=>[k,0]));
  for(let i=0;i<amount;i++){
    const total=existing.length+i+1;
    const choice=[...keys].filter(k=>proportions[k]>0).sort((a,b)=>(total*proportions[b]/100-counts[b])-(total*proportions[a]/100-counts[a]))[0];
    counts[choice]++;planned[choice]++;
  }
  return planned;
}
function percentages(counts,total){
  const keys=Object.keys(counts);
  const raw=keys.map(k=>100*counts[k]/total);
  const floors=raw.map(Math.floor);
  let extra=100-floors.reduce((a,b)=>a+b,0);
  const order=keys.map((_,i)=>i).sort((a,b)=>(raw[b]-floors[b])-(raw[a]-floors[a]));
  for(let i=0;i<extra;i++)floors[order[i]]++;
  return Object.fromEntries(keys.map((k,i)=>[k,floors[i]]));
}
export function refillPlan(state,settings,stock,now=new Date()){
  const target=refillTarget(settings);
  const count=Math.max(0,Math.min(REFILL_BATCH_MAX,target-stock.length));
  if(!count)return {target,count,batch:null};
  const day=amsterdamTime(now).day;
  const cutoff=now.getTime()-14*86400000;
  const recentIds=new Set((state.publishLog||[]).filter(l=>l.live&&l.instagram==='vierdaagselogeren'&&Date.parse(l.at)>=cutoff).map(l=>l.postId));
  const recent=state.posts.filter(p=>recentIds.has(p.id));
  const mixBase=[...stock,...recent];
  const audiences=chooseMix(['walker','provider'],{walker:settings.walkerPercent,provider:100-settings.walkerPercent},mixBase.map(p=>p.audience),count);
  const formats=chooseMix(['photo','carousel','graphic'],settings.formatMix,mixBase.map(p=>p.format),count);
  const end=new Date(day+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+Math.max(14,settings.horizonDays)-1);
  return {target,count,batch:{title:'Automatische voorraad '+day,periodStart:day,periodEnd:end.toISOString().slice(0,10),requestedCount:count,walkerShare:audiences.walker,providerShare:audiences.provider,formatMix:percentages(formats,count),sourceMode:'website',language:settings.language,platformMode:'instagram'}};
}
