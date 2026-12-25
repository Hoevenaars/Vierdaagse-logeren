import { randomUUID } from 'node:crypto';
import { rest, remoteStoreEnabled } from './remote-store.mjs';
import { mediaBytes, mediaPayload } from './media-object-store.mjs';
const TABLE = 'vierdaagse_social_studio';
const MEDIA = 'vierdaagse_social_media';
const LOCK = 'instagram:studio-lock:v1';
const filter = (id, more = {}) => '?' + new URLSearchParams({id:'eq.'+id,...more});
const stamp = () => new Date().toISOString();

export function createPublishDb(request = rest) {
  async function get(id) {
    const rows = await request(TABLE,{query:filter(id,{select:'state'})});
    return rows?.[0]?.state ?? null;
  }
  async function insert(id,state) {
    const rows = await request(TABLE,{method:'POST',prefer:'resolution=ignore-duplicates,return=representation',body:{id,state,updated_at:stamp()}});
    return rows?.length === 1;
  }
  async function cas(id, owner, state) {
    const rows = await request(TABLE,{method:'PATCH',query:filter(id,{'state->>owner':'eq.'+owner}),prefer:'return=representation',body:{state,updated_at:stamp()}});
    return rows?.length === 1;
  }
  return {
    get,
    insert,
    async saveSettings(id,previous,next) {
      const ok=previous ? await cas(id,previous.owner,next) : await insert(id,next);
      if(!ok) throw new Error('Instellingen zijn ondertussen gewijzigd; vernieuw het dashboard.');
      return next;
    },
    async withLock(fn) {
      // Primary key makes bootstrapping safe; conditional PATCH is atomic.
      await insert(LOCK,{owner:'free'});
      const owner = randomUUID();
      if (!await cas(LOCK,'free',{owner,startedAt:stamp()})) throw new Error('Studio is bezig; probeer later opnieuw.');
      try { return await fn(); }
      finally {
        if (!await cas(LOCK,owner,{owner:'free'})) throw new Error('Studio-vergrendeling vereist beheercontrole.');
      }
    },
    async saveJob(id, job) {
      const current = await get(id);
      if (!current || current.owner !== job.owner || !await cas(id,job.owner,job)) throw new Error('Publicatiejob niet meer in eigendom.');
    },
    async getRender(name) {
      const rows = await request(MEDIA,{query:filter('renders/'+name,{select:'payload'})});
      if (!rows?.[0]?.payload) throw new Error('Duurzame render ontbreekt.');
      return mediaBytes(rows[0].payload);
    },
    async putAsset(id, bytes) {
      const row = {id,kind:'renders',name:id+'.jpg',mime:'image/jpeg',payload:await mediaPayload(bytes,'image/jpeg'),updated_at:stamp()};
      await request(MEDIA,{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',body:row});
    },
    async getAsset(id) {
      const rows = await request(MEDIA,{query:filter(id,{select:'payload,mime'})});
      const row = rows?.[0];
      if (!row || row.mime !== 'image/jpeg') return null;
      return mediaBytes(row.payload);
    },
  };
}

export async function withRemoteStudioLock(fn) {
  if (!remoteStoreEnabled()) return fn();
  return createPublishDb().withLock(fn);
}
