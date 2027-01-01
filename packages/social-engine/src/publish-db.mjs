import { randomUUID } from 'node:crypto';
import { rest, remoteStoreEnabled } from './remote-store.mjs';
import { mediaTable, studioTable } from './brand-config.mjs';
const TABLE = studioTable();
const MEDIA = mediaTable();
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
      return Buffer.from(rows[0].payload,'base64');
    },
    async availableRenderNames(names) {
      const unique=[...new Set(names)].filter(n=>typeof n==='string'&&/^[-a-zA-Z0-9._]+\.png$/.test(n)&&!n.includes('..'));
      const found=new Set();
      for(let i=0;i<unique.length;i+=40){
        const ids=unique.slice(i,i+40).map(n=>'renders/'+n);
        const rows=await request(MEDIA,{query:'?'+new URLSearchParams({id:'in.('+ids.join(',')+')',select:'id'})});
        for(const row of rows||[])if(ids.includes(row.id))found.add(row.id.slice(8));
      }
      return found;
    },
    async putRender(name, bytes) {
      if(typeof name!=='string'||!/^[-a-zA-Z0-9._]+\.png$/.test(name)||name.includes('..')||!Buffer.isBuffer(bytes)||bytes.length<8)throw Error('Ongeldige render.');
      const row={id:'renders/'+name,kind:'renders',name,mime:'image/png',payload:bytes.toString('base64'),updated_at:stamp()};
      await request(MEDIA,{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',body:row});
    },
    async putAsset(id, bytes) {
      const row = {id,kind:'renders',name:id+'.jpg',mime:'image/jpeg',payload:bytes.toString('base64'),updated_at:stamp()};
      await request(MEDIA,{method:'POST',prefer:'resolution=ignore-duplicates,return=minimal',body:row});
    },
    async getAsset(id) {
      const rows = await request(MEDIA,{query:filter(id,{select:'payload,mime'})});
      const row = rows?.[0];
      if (!row || row.mime !== 'image/jpeg') return null;
      return Buffer.from(row.payload,'base64');
    },
  };
}

export async function withRemoteStudioLock(fn) {
  if (!remoteStoreEnabled()) return fn();
  return createPublishDb().withLock(fn);
}
