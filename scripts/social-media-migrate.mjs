// Explicit operator tool; no automatic migration or deletion.
// Usage: node scripts/social-media-migrate.mjs [--apply] [--rollback] [--limit=10]
import { rest } from '../packages/social-engine/src/remote-store.mjs';
import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';
import { SETTINGS_ID } from '../packages/social-engine/src/machine-settings.mjs';
import { mediaBytes, mediaPayload, storagePointer } from '../packages/social-engine/src/media-object-store.mjs';

const args=process.argv.slice(2);
const apply=args.includes('--apply');
const rollback=args.includes('--rollback');
const limit=Number(args.find(x=>x.startsWith('--limit='))?.split('=')[1]||10);
const table='vierdaagse_social_media';
if(args.some(x=>!['--apply','--rollback'].includes(x)&&!/^--limit=\d+$/.test(x))||!Number.isInteger(limit)||limit<1||limit>25) throw new Error('Gebruik --limit=1 t/m 25.');
if(!process.env.VIERDAAGSE_DB_URL||!process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY||!process.env.VIERDAAGSE_ADMIN_DB_KEY) throw new Error('Databaseconfiguratie ontbreekt.');
if(apply&&process.env.SOCIAL_MEDIA_MIGRATION_CONFIRMED!=='1') throw new Error('Expliciete migratiebevestiging ontbreekt.');
if(apply&&!rollback&&process.env.SOCIAL_MEDIA_OBJECT_WRITES!=='1') throw new Error('Activeer eerst bewezen compatibele media-opslag in productie.');

const query=params=>'?' + new URLSearchParams(params);
const select=()=>rest(table,{query:query({select:'id,updated_at,mime',payload:(rollback?'like.':'not.like.')+'storage:v1:*',order:'id.asc',limit:String(limit)})});
const db=createPublishDb();

async function run(){
  const rows=await select();
  if(!Array.isArray(rows)) throw new Error('Ongeldige media-inventaris.');
  if(!apply){console.log(JSON.stringify({mode:'dry-run',rollback,batchCount:rows.length,limit}));return;}
  const settings=await db.get(SETTINGS_ID);
  if(settings?.mode!=='off') throw new Error('Zet de publicatiemachine aantoonbaar uit voor migratie.');
  let updated=0,skipped=0;
  for(const candidate of rows){
    const records=await rest(table,{query:query({select:'payload,mime,updated_at',id:'eq.'+candidate.id})});
    const row=records?.[0];
    if(!row||row.updated_at!==candidate.updated_at||Boolean(storagePointer(row.payload))!==rollback){skipped++;continue;}
    const bytes=await mediaBytes(row.payload);
    const payload=await mediaPayload(bytes,row.mime,{enabled:!rollback});
    const result=await rest(table,{method:'PATCH',query:query({id:'eq.'+candidate.id,updated_at:'eq.'+row.updated_at,select:'id'}),prefer:'return=representation',body:{payload,updated_at:new Date().toISOString()}});
    if(result?.length!==1){skipped++;continue;}
    updated++;
  }
  console.log(JSON.stringify({mode:'apply',rollback,updated,skipped}));
}

if(apply) await db.withLock(run); else await run();
