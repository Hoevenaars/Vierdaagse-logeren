import { createPublishDb } from './publish-db.mjs';
import { runUnifiedDue, liveUnifiedEnabled } from './unified-publisher.mjs';
import { remoteStoreEnabled } from './remote-store.mjs';
import { updateState } from './store.mjs';
import { inventoryWebsiteContent } from './content-library.mjs';
import { syncSimulatedBatches } from './engine.mjs';

export async function runScheduledInstagram() {
  if (!liveUnifiedEnabled()) return {mode:'disabled',results:[]};
  if (!remoteStoreEnabled()) throw new Error('Duurzame studio-opslag ontbreekt.');
  const currentSources=new Map(inventoryWebsiteContent().map(source=>[source.sourceId,source.contentHash]));
  const results=await updateState(async state=>{
    const published=await runUnifiedDue(state,{db:createPublishDb(),currentSources});
    syncSimulatedBatches(state);
    return published;
  },undefined,{stateOnly:true});
  return {mode:'live',results};
}
