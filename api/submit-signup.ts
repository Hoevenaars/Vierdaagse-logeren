import { publicFormGate } from '../src/lib/public-form-limit.mjs';
import { z } from 'zod';
import { captureState, sanitizeAttribution } from '../src/lib/lead-attribution.mjs';
import { recordTrackEvent } from '../src/lib/track-store.mjs';
import { notificationRecipients, renderSignupConfirmation, renderSignupNotification } from '../src/lib/form-mail.mjs';
import { clientKey, rateLimit } from '../src/lib/signup-guard.mjs';
export const config = { runtime: 'edge' };
const optional = (n: number) => z.string().trim().max(n).optional().transform(x => x || null);
const schema = z.object({
  kind: z.enum(['walker','provider']),
  locale: z.enum(['nl','en','de']).default('nl'),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).transform(x => x.toLowerCase()),
  accommodation_type: z.enum(['camping','camper','hotel','bb','private','group','holiday_home','other']),
  accommodation_name: optional(120),
  party_size: z.preprocess(x => x === '' || x == null ? null : Number(x), z.number().int().min(1).max(500).nullable()),
  town: optional(120),
  phone: z.string().trim().max(40).optional().transform(x=>x||null).refine(x=>x===null||(/^[+0-9(). -]+$/.test(x)&&x.length>=3)),
  message: optional(2000),
  privacy: z.literal('1'),
  partner_contact: z.literal('1').optional(),
  consent_version: z.enum(['walker-2026-12-03-v2','walker-2026-12-03-v3']).optional(),
  website_hp: z.string().max(200).optional()
}).refine(x => x.kind === 'walker' ? x.phone===null && x.party_size!==null && (!x.partner_contact || !!x.consent_version) : !!x.town && !x.partner_contact && !x.consent_version);
const json = (body: object, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type':'application/json','Cache-Control':'no-store'}});
export default async function handler(req: Request): Promise<Response> {
  if(req.method !== 'POST') return json({error:'Method not allowed'},405);
  const origin=req.headers.get('origin');
  if(origin && origin !== new URL(req.url).origin) return json({error:'Invalid origin'},403);
  try {
    if(Number(req.headers.get('content-length')||0)>10000)return json({error:'Request too large'},413);
    const raw=await req.text();
    if(new TextEncoder().encode(raw).length>10000)return json({error:'Request too large'},413);
    const body=req.headers.get('content-type')?.includes('application/json') ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
    if(body?.website_hp)return json({success:true});
    if(process.env.VIERDAAGSE_FORM_LIMIT_MODE!=='enforce' && !String(process.env.VIERDAAGSE_DB_URL||'').includes('example.invalid') && !rateLimit(clientKey(req)))return json({error:'Too many requests'},429);
    const parsed=schema.safeParse(body);
    if(!parsed.success)return json({error:'Invalid registration'},400);
    const gate=await publicFormGate(req,'signup');
    if(gate)return gate;
    const {privacy,website_hp,partner_contact,consent_version,accommodation_name,...data}=parsed.data;
    if(data.kind==='provider' && accommodation_name){
      data.message = [`Accommodatie: ${accommodation_name}`, data.message].filter(Boolean).join('\n');
    }
    const url=process.env.VIERDAAGSE_DB_URL, key=process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY, write=process.env.VIERDAAGSE_DB_WRITE_KEY;
    if(!url||!key||!write)return json({error:'Registration unavailable'},503);
    const admin=process.env.VIERDAAGSE_ADMIN_DB_KEY;
    if(admin){
      const lookup=new URL(url.replace(/\/$/,'')+'/rest/v1/vierdaagse_aanmeldingen');
      lookup.searchParams.set('select','id');
      lookup.searchParams.set('kind','eq.'+data.kind);
      lookup.searchParams.set('email','eq.'+data.email);
      lookup.searchParams.set('limit','1');
      const existing=await fetch(lookup,{headers:{apikey:key,'x-vierdaagse-admin-key':admin,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})}});
      if(existing.ok){
        const found=await existing.json().catch(()=>null);
        if(Array.isArray(found)&&found.length)return json({success:true,duplicate:true});
      }
    }
    const attribution=sanitizeAttribution(body?.attribution);
    const attribution_capture=captureState(body?.attribution, attribution);
    const row={...data,attribution,attribution_capture,consented_at:new Date().toISOString(),partner_contact_requested:partner_contact==='1',consent_version:consent_version??null};
    const headers={apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{}),'x-vierdaagse-write-key':write,'Content-Type':'application/json',Prefer:'return=minimal'};
    let stored=await fetch(url.replace(/\/$/,'')+'/rest/v1/vierdaagse_aanmeldingen',{method:'POST',headers,body:JSON.stringify(row)});
    if(!stored.ok){
      const detail=await stored.text().catch(()=>'');
      if(/attribution_capture|schema cache|column/i.test(detail) || stored.status===400){
        const {attribution_capture:_capture,...fallback}=row;
        stored=await fetch(url.replace(/\/$/,'')+'/rest/v1/vierdaagse_aanmeldingen',{method:'POST',headers,body:JSON.stringify(fallback)});
      }
    }
    if(!stored.ok){console.error('Registration storage failed',stored.status);return json({error:'Registration unavailable'},503);}
    try{await recordTrackEvent({event:'signup_completed',kind:data.kind,path:typeof body?.path==='string'?body.path:null,attribution});}catch{/* Aanmelding blijft staan als de funnelmeting faalt. */}
    const resend=process.env.RESEND_API_KEY,owner=process.env.OWNER_EMAIL;
    if(resend&&owner){
      try{
        const notice=renderSignupNotification(row);
        const mail=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+resend,'Content-Type':'application/json'},body:JSON.stringify({from:'Vierdaagse Logeren <contact@vierdaagselogeren.nl>',...notificationRecipients(owner),reply_to:data.email,subject:notice.subject,text:notice.text,html:notice.html})});
        if(!mail.ok)console.error('Registration notification failed',mail.status);
      }catch{console.error('Registration notification failed');}
      try{
        const confirm=renderSignupConfirmation(row);
        const copy=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+resend,'Content-Type':'application/json'},body:JSON.stringify({from:'Vierdaagse Logeren <contact@vierdaagselogeren.nl>',to:[confirm.to],reply_to:confirm.replyTo,subject:confirm.subject,text:confirm.text,html:confirm.html})});
        if(!copy.ok)console.error('Registration confirmation failed',copy.status);
      }catch{console.error('Registration confirmation failed');}
    }
    return json({success:true});
  }catch{return json({error:'Registration unavailable'},503);}
}
