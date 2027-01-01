import { z } from 'zod';
import { ORIGIN, SESSION, FLOW, cookie, noStore, sameOrigin, validSession, ready } from '../src/lib/admin-auth.mjs';
import { recordLoginEvent } from '../src/lib/admin-login-guard.mjs';
const columns='id,kind,name,email,accommodation_type,party_size,town,message,website,locale,status,consented_at,created_at,phone,partner_contact_requested,consent_version,attribution,attribution_capture';
const legacyColumns='id,kind,name,email,accommodation_type,party_size,town,message,website,locale,status,consented_at,created_at,phone,partner_contact_requested,consent_version,attribution';
const patchSchema=z.object({id:z.uuid(),status:z.enum(['new','reviewed','closed'])}).strict();
const pageSize=250;
export default async function handler(req:any,res:any) {
  noStore(res);
  res.setHeader('Vary','Cookie');
  if(req.headers.host!==new URL(ORIGIN).host||!ready())return res.status(503).json({error:'Beheer is niet beschikbaar.'});
  if(!validSession(req))return res.status(401).json({error:'Log in om aanmeldingen te bekijken.'});
  if(req.method==='POST') {
    if(!sameOrigin(req))return res.status(403).json({error:'Ongeldige aanvraag.'});
    res.setHeader('Set-Cookie',[cookie(SESSION,'',0),cookie(FLOW,'',0)]);
    try { await recordLoginEvent(req,'logout'); } catch { /* Uitloggen blijft mogelijk. */ }
    return res.status(204).end();
  }
  if(req.method!=='GET'&&req.method!=='PATCH')return res.status(405).end();
  if(req.method==='PATCH'&&!sameOrigin(req))return res.status(403).json({error:'Ongeldige aanvraag.'});
  const base=process.env.VIERDAAGSE_DB_URL,key=process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY,admin=process.env.VIERDAAGSE_ADMIN_DB_KEY;
  if(!base||!key||!admin)return res.status(503).json({error:'Database is niet beschikbaar.'});
  try {
    const url=new URL(base.replace(/\/$/,'')+'/rest/v1/vierdaagse_aanmeldingen');
    const headers:Record<string,string>={apikey:key,'x-vierdaagse-admin-key':admin};
    if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
    if(req.method==='GET'){
      const input=req.query?.offset??'0';
      if(typeof input!=='string'||!/^\d{1,7}$/.test(input))return res.status(400).json({error:'Ongeldige pagina.'});
      const offset=Number(input);
      if(offset>1000000||offset%pageSize!==0)return res.status(400).json({error:'Ongeldige pagina.'});
      url.searchParams.set('select',columns);
      url.searchParams.set('order','created_at.desc,id.desc');
      url.searchParams.set('offset',String(offset));
      url.searchParams.set('limit',String(pageSize+1));
      let r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(10000)});
      if(!r.ok){
        url.searchParams.set('select',legacyColumns);
        r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(10000)});
      }
      if(!r.ok)return res.status(502).json({error:'Aanmeldingen konden niet worden geladen.'});
      const rows=await r.json();
      if(!Array.isArray(rows))return res.status(502).json({error:'Ongeldig databaseantwoord.'});
      return res.status(200).json({rows:rows.slice(0,pageSize),hasMore:rows.length>pageSize,nextOffset:offset+pageSize});
    }
    if(!String(req.headers['content-type']||'').includes('application/json'))return res.status(415).json({error:'Ongeldig verzoek.'});
    const parsed=patchSchema.safeParse(req.body);
    if(!parsed.success)return res.status(400).json({error:'Ongeldige status.'});
    url.searchParams.set('id','eq.'+parsed.data.id);
    url.searchParams.set('select','id,status');
    const r=await fetch(url,{method:'PATCH',headers:{...headers,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({status:parsed.data.status}),redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!r.ok)return res.status(502).json({error:'Status opslaan mislukt.'});
    const rows=await r.json();
    if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==parsed.data.id||rows[0].status!==parsed.data.status)return res.status(409).json({error:'Aanmelding niet bijgewerkt.'});
    return res.status(200).json({id:rows[0].id,status:rows[0].status});
  } catch {
    return res.status(502).json({error:'Verbinding met de database mislukt.'});
  }
}
