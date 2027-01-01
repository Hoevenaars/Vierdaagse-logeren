import { createPublishDb } from './publish-db.mjs';
import { runUnifiedDue, dashboardInfrastructureEnabled } from './unified-publisher.mjs';
import { remoteStoreEnabled, persistRemoteStore } from './remote-store.mjs';
import { updateState } from './store.mjs';
import { inventoryWebsiteContent } from './content-library.mjs';
import { syncSimulatedBatches } from './engine.mjs';
import { settingsId,machineSettings,autoAllowed,machineEligible } from './machine-settings.mjs';

import { runDailyStories, alertStoryFailures } from './story-publisher.mjs';
import { normalizeStockCaptions, prepareNextAutomatic } from './automatic-stock.mjs';

export async function runScheduledInstagram({trigger='automatic',postId=null}={}) {
  if (!dashboardInfrastructureEnabled() || !remoteStoreEnabled()) return {mode:'disabled',results:[]};
  const db=createPublishDb();
  const SETTINGS_ID=settingsId();
  const initial=machineSettings(await db.get(SETTINGS_ID));
  if(initial.mode!==trigger || (trigger==='manual'&&!postId))return {mode:'disabled',results:[]};
  const currentSources=new Map(inventoryWebsiteContent().map(source=>[source.sourceId,source.contentHash]));
  const results=await updateState(async state=>{
    const settings=machineSettings(await db.get(SETTINGS_ID)),now=new Date();
    if(settings.mode!==trigger||settings.owner!==initial.owner)return [];
    if(trigger==='automatic') await normalizeStockCaptions(state,db,now);
    const policyCheck=async()=>{
      const latest=machineSettings(await db.get(SETTINGS_ID));
      if(latest.mode!==trigger||latest.owner!==settings.owner)throw Error('Machine gepauzeerd of instellingen gewijzigd.');
    };
    const env={...process.env,SOCIAL_PUBLICATION_NOT_BEFORE:new Date(Math.max(Date.parse(process.env.SOCIAL_PUBLICATION_NOT_BEFORE),Date.parse(settings.activatedAt))).toISOString()};
    if(trigger==='automatic'&&!autoAllowed(settings,state,now))return runDailyStories(state,{db,currentSources,env,now,policyCheck});
    let target=postId;
    if(trigger==='automatic'){
      await policyCheck();
      target=await prepareNextAutomatic(state,{db,currentSources,now});
      if(!target)return [{status:'no_eligible_stock'}];
      // The exact approved content and day slot must survive a crash before any Meta request.
      await persistRemoteStore(state,{stateOnly:true});
    }
    const published=await runUnifiedDue(state,{db,currentSources,env,now,policyCheck,allowFuture:trigger==='manual',allowAutomatic:trigger==='automatic',allowPost:post=>post.id===target&&machineEligible(post,settings,now,trigger,postId)});
    syncSimulatedBatches(state);
    return published;
  },undefined,{stateOnly:true});
  if(trigger==='automatic')await alertStoryFailures(results.filter(r=>r.channel),{db});
  return {mode:trigger,results};
}
