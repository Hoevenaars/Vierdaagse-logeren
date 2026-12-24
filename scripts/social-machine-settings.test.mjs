import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_SETTINGS,machineSettings,editSettings,changeMode,amsterdamTime,autoAllowed,machineEligible,allocateMix,proposedBatch} from '../packages/social-engine/src/machine-settings.mjs';
import {planSlots} from '../packages/social-engine/src/planner.mjs';
import {dashboardInfrastructureEnabled} from '../packages/social-engine/src/unified-publisher.mjs';
const date=new Date('2026-12-24T11:00:00Z');
const initial=machineSettings(null);
const manual=changeMode(initial,'manual',{confirmed:true,ready:true,now:date});
const automatic=changeMode(manual,'automatic',{confirmed:true,ready:true,hasTest:true});
test('missing or malformed settings fail closed; explicit confirmation and successful first post required',()=>{
 assert.equal(initial.mode,'off');
 assert.equal(machineSettings({...manual,activatedAt:null}).mode,'off');
 assert.equal(machineSettings({...manual,formatMix:{photo:100,carousel:100,graphic:0}}).mode,'off');
 assert.throws(()=>changeMode(initial,'manual',{ready:true}));
 assert.throws(()=>changeMode(initial,'manual',{confirmed:true}));
 assert.throws(()=>changeMode(manual,'automatic',{confirmed:true,ready:true}));
 assert.equal(automatic.activatedAt,manual.activatedAt);
 assert.equal(changeMode(manual,'off').activatedAt,null);
 assert.notEqual(changeMode(changeMode(manual,'off'),'manual',{confirmed:true,ready:true}).owner,manual.owner);
});
test('valid settings and exact mix, invalid limits rejected',()=>{
 const set=editSettings(initial,{...initial,postsPerWeek:2,days:[6,0],time:'10:15',walkerPercent:100,formatMix:{photo:50,carousel:50,graphic:0}},date);
 assert.deepEqual(set.days,[0,6]);assert.notEqual(set.owner,initial.owner);
 assert.throws(()=>editSettings(initial,{...initial,days:[1,1,1]}));
 assert.throws(()=>editSettings(initial,{...initial,time:'19:01'}));
 assert.throws(()=>editSettings(initial,{...initial,formatMix:{photo:100,carousel:1,graphic:0}}));
 assert.deepEqual(allocateMix(7,{photo:60,carousel:30,graphic:10}),{photo:4,carousel:2,graphic:1});
 assert.deepEqual(allocateMix(3,{photo:0,carousel:0,graphic:100}),{photo:0,carousel:0,graphic:3});
 const b=proposedBatch(set,date);assert.equal(b.platformMode,'instagram');assert.equal(b.requestedCount,9);assert.equal(b.providerShare,0);
 assert.equal(proposedBatch({...set,postsPerWeek:7,horizonDays:90},date).requestedCount,20);
});
test('calendar uses Amsterdam time, weekend settings, DST and existing daily slot',()=>{
 assert.equal(amsterdamTime(new Date('2027-07-01T22:30:00Z')).day,'2027-07-02');
 assert.deepEqual(planSlots('2027-03-27','2027-03-29',3,[],{days:[0,1,6],time:'19:15'}),['2027-03-27T18:15:00.000Z','2027-03-28T17:15:00.000Z','2027-03-29T17:15:00.000Z']);
 assert.deepEqual(planSlots('2027-03-28','2027-03-28',1,[],{days:[0],time:'02:15'}),[]);
 assert.deepEqual(planSlots('2027-03-27','2027-03-28',3,['2027-03-27T11:30:00Z'],{days:[0,6],time:'19:00'}),['2027-03-28T17:00:00.000Z']);
});
test('manual explicit target, new approval and schedule; no cross-channel or unapproved post',()=>{
 const p={id:'a',batchId:'b',platforms:['instagram'],status:'scheduled',scheduledAt:'2026-12-24T11:15:00Z',instagramApproval:{at:'2026-12-24T11:10:00Z'}};
 const now=new Date('2026-12-24T12:00:00Z');
 assert.equal(machineEligible(p,manual,now,'manual','a'),true);
 for(const q of [{...p,id:'other'},{...p,platforms:['instagram','facebook']},{...p,status:'approved'},{...p,instagramApproval:{at:'2026-12-24T10:00:00Z'}},{...p,scheduledAt:'2026-12-25T10:00:00Z'}])assert.equal(machineEligible(q,manual,now,'manual','a'),false);
 assert.equal(machineEligible(p,initial,now,'manual','a'),false);
 assert.equal(machineEligible(p,automatic,new Date('2026-12-25T12:00:00Z'),'automatic'),false);
});
test('automatic has daily/weekly guard and selected time',()=>{
 const s={...automatic,days:[4,5],postsPerWeek:2,time:'13:00'};
 const now=new Date('2026-12-24T12:00:00Z');
 const log=at=>({live:true,instagram:'vierdaagselogeren',at});
 assert.equal(autoAllowed(s,{publishLog:[]},now),true);
 assert.equal(autoAllowed(s,{publishLog:[]},new Date('2026-12-24T11:59:00Z')),false);
 assert.equal(autoAllowed(s,{publishLog:[log('2026-12-24T08:00:00Z')]},now),false);
 assert.equal(autoAllowed(s,{publishLog:[log('2026-12-21T11:00:00Z'),log('2026-12-22T11:00:00Z')]},now),false);
 assert.equal(autoAllowed(initial,{publishLog:[]},now),false);
});
test('dashboard production gate requires explicit safe legacy values, lockdown and production',()=>{
 const env={VERCEL_ENV:'production',SOCIAL_DASHBOARD_CONTROL:'1',SOCIAL_DASHBOARD_LOCKDOWN:'0',SOCIAL_LIVE_PUBLISH:'0',SOCIAL_UNIFIED_LIVE:'0',SOCIAL_PUBLISH_PAUSED:'1',SOCIAL_PUBLISH_MEDIA_KEY:'x'.repeat(32),SOCIAL_UNIFIED_ACCOUNT_ID:'123',SOCIAL_PUBLICATION_NOT_BEFORE:'2026-12-24T11:00:00Z',META_UNIFIED_ACCESS_TOKEN:'mock'};
 assert.equal(dashboardInfrastructureEnabled(env),true);
 for(const patch of [{VERCEL_ENV:'preview'},{SOCIAL_DASHBOARD_LOCKDOWN:'1'},{SOCIAL_DASHBOARD_CONTROL:''},{SOCIAL_LIVE_PUBLISH:'1'},{SOCIAL_UNIFIED_LIVE:'1'},{SOCIAL_PUBLISH_PAUSED:'0'},{META_UNIFIED_ACCESS_TOKEN:''}])assert.equal(dashboardInfrastructureEnabled({...env,...patch}),false);
});

test('stock planning keeps the requested audience proportion and mixes providers throughout',async()=>{
 const {audiencePlan}=await import('../packages/social-engine/src/planner.mjs');
 const plan=audiencePlan(20,16,4);
 assert.equal(plan.filter(a=>a==='walker').length,16);
 assert.equal(plan.filter(a=>a==='provider').length,4);
 assert.ok(plan.slice(0,5).includes('provider'));
 assert.ok(plan.slice(5,10).includes('provider'));
 assert.deepEqual(audiencePlan(4,0,4),Array(4).fill('provider'));
});
