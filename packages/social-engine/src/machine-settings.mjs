import { randomUUID } from 'node:crypto';
import { loadBrandConfig } from './brand-config.mjs';
export function settingsId(env=process.env){return loadBrandConfig(env).dashboard.settingsId;}
export const SETTINGS_ID=settingsId();
export function defaultMachineSettings(env=process.env){return structuredClone(loadBrandConfig(env).dashboard.defaultSettings);}
export const DEFAULT_SETTINGS=Object.freeze({mode:'off',activatedAt:null,postsPerWeek:3,days:[1,3,5],time:'19:00',walkerPercent:80,formatMix:{photo:60,carousel:30,graphic:10},horizonDays:30,sourceMode:'website',language:'nl',owner:'uninitialized',updatedAt:null});
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function machineSettings(row) {
  const defaults=defaultMachineSettings();
  if(!row||!['off','manual','automatic'].includes(row.mode)||!integer(row.postsPerWeek,1,7)||!Array.isArray(row.days)||row.days.length!==row.postsPerWeek||new Set(row.days).size!==row.days.length||!row.days.every(d=>integer(d,0,6))||typeof row.time!=='string'||!/^([01]\d|2[0-3]):(00|15|30|45)$/.test(row.time)||!integer(row.walkerPercent,0,100)||!integer(row.horizonDays,7,90)||!['website','owner','combined'].includes(row.sourceMode)||!['nl','en','de'].includes(row.language)||!['photo','carousel','graphic'].every(k=>integer(row.formatMix?.[k],0,100))||Object.values(row.formatMix).reduce((a,b)=>a+b,0)!==100) return defaults;
  if(row.mode!=='off'&&!Number.isFinite(Date.parse(row.activatedAt)))return defaults;
  return {...structuredClone(row),days:[...row.days].sort()};
}
export function editSettings(current,input,now=new Date()) {
  const clean={...current,postsPerWeek:input.postsPerWeek,days:input.days,time:input.time,walkerPercent:input.walkerPercent,formatMix:{photo:input.formatMix?.photo,carousel:input.formatMix?.carousel,graphic:input.formatMix?.graphic},horizonDays:input.horizonDays,sourceMode:input.sourceMode,language:input.language,owner:randomUUID(),updatedAt:now.toISOString()};
  const validated=machineSettings(clean);
  if(validated.owner!==clean.owner) throw Error('Controleer frequentie, dagen, kwartiertijd, percentages (samen 100%) en de overige instellingen.');
  return validated;
}
export function changeMode(current,mode,{confirmed=false,hasTest=false,ready=false,now=new Date()}={}) {
  if(!['off','manual','automatic'].includes(mode))throw Error('Ongeldige modus.');
  if(mode!=='off'&&(!confirmed||!ready))throw Error('Bevestiging en complete productiekoppeling vereist.');
  if(mode==='automatic'&&!hasTest)throw Error('Publiceer eerst één expliciet gekozen testpost.');
  return {...current,mode,activatedAt:mode==='off'?null:current.mode==='off'?now.toISOString():current.activatedAt,owner:randomUUID(),updatedAt:now.toISOString()};
}
export function amsterdamTime(now) {
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]));
  const day=p.year+'-'+p.month+'-'+p.day;
  const weekday=new Date(day+'T12:00:00Z').getUTCDay();
  const monday=new Date(day+'T12:00:00Z');monday.setUTCDate(monday.getUTCDate()-((weekday+6)%7));
  return {day,weekday,time:p.hour+':'+p.minute,week:monday.toISOString().slice(0,10)};
}
export function autoAllowed(settings,state,now) {
  if(settings.mode!=='automatic')return false;
  const local=amsterdamTime(now);
  if(!settings.days.includes(local.weekday)||local.time<settings.time)return false;
  const logs=(state.publishLog||[]).filter(x=>x.live===true&&x.instagram===loadBrandConfig().platforms.instagram.username&&Number.isFinite(Date.parse(x.at))).map(x=>amsterdamTime(new Date(x.at)));
  return !logs.some(x=>x.day===local.day)&&logs.filter(x=>x.week===local.week).length<settings.postsPerWeek;
}
export function machineEligible(post,settings,now,trigger,target) {
  if(!Number.isFinite(Date.parse(settings.activatedAt))||!post.batchId||post.platforms?.length!==1||post.platforms[0]!=='instagram'||post.status!=='scheduled'||!Number.isFinite(Date.parse(post.scheduledAt))||!Number.isFinite(Date.parse(post.instagramApproval?.at))||Date.parse(post.instagramApproval.at)<Date.parse(settings.activatedAt)||Date.parse(post.scheduledAt)<Date.parse(settings.activatedAt))return false;
  if(trigger==='manual')return settings.mode==='manual'&&post.id===target;
  return settings.mode==='automatic'&&Date.parse(post.scheduledAt)<=now.getTime()&&amsterdamTime(new Date(post.scheduledAt)).day===amsterdamTime(now).day;
}
export function allocateMix(total,mix) {
  const keys=['photo','carousel','graphic'];const result=Object.fromEntries(keys.map(k=>[k,Math.floor(total*mix[k]/100)]));
  const order=[...keys].sort((a,b)=>(total*mix[b]/100-result[b])-(total*mix[a]/100-result[a]));
  const remaining=total-Object.values(result).reduce((a,b)=>a+b,0);
  for(let i=0;i<remaining;i++)result[order[i]]++;
  return result;
}
export function proposedBatch(settings,now=new Date()) {
  const {day}=amsterdamTime(now);const end=new Date(day+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+settings.horizonDays-1);
  const count=Math.max(1,Math.min(20,Math.ceil(settings.horizonDays*settings.postsPerWeek/7)));
  const walkers=Math.round(count*settings.walkerPercent/100);
  return {title:'Contentvoorraad '+day,periodStart:day,periodEnd:end.toISOString().slice(0,10),requestedCount:count,walkerShare:walkers,providerShare:count-walkers,sourceMode:settings.sourceMode,language:settings.language,platformMode:'instagram',formatMix:settings.formatMix};
}
