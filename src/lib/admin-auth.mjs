import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const ORIGIN = 'https://www.vierdaagselogeren.nl';
export const CALLBACK = ORIGIN + '/api/callback';
export const OWNER_ID = 294011166;
export const SESSION = '__Host-vl-admin';
export const FLOW = '__Host-vl-oauth';
export const SESSION_SECONDS = 8 * 60 * 60;

export function noStore(res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}
export function ready() {
  return typeof process.env.VIERDAAGSE_ADMIN_SESSION_KEY === 'string'
    && process.env.VIERDAAGSE_ADMIN_SESSION_KEY.length >= 64;
}
export function cookie(name,value,seconds) {
  return name+'='+value+'; Path=/; Max-Age='+seconds+'; HttpOnly; Secure; SameSite=Lax';
}
export function getCookie(req,name) {
  const values=String(req.headers.cookie || '').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
  return values.length===1 ? values[0].slice(name.length+1) : '';
}
export function equal(a,b) {
  if(typeof a!=='string'||typeof b!=='string'||a.length>4096||b.length>4096) return false;
  const x=Buffer.from(a),y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
function sign(payload,purpose) {
  if(!ready()) throw new Error('Admin unavailable');
  return createHmac('sha256',process.env.VIERDAAGSE_ADMIN_SESSION_KEY).update(purpose+'\n'+payload).digest('base64url');
}
export function issueSession(now=Date.now()) {
  const payload=Buffer.from(JSON.stringify({sub:OWNER_ID,iat:now,exp:now+SESSION_SECONDS*1000,nonce:randomBytes(16).toString('base64url')})).toString('base64url');
  return payload+'.'+sign(payload,'session');
}
export function validSession(req,now=Date.now()) {
  if(!ready()) return false;
  const token=getCookie(req,SESSION);
  if(token.length>2048) return false;
  const parts=token.split('.');
  if(parts.length!==2||!equal(parts[1],sign(parts[0],'session'))) return false;
  try {
    const p=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
    return p.sub===OWNER_ID && Number.isSafeInteger(p.iat) && Number.isSafeInteger(p.exp)
      && p.iat<=now && p.exp>now && p.exp-p.iat===SESSION_SECONDS*1000;
  } catch { return false; }
}
export function newFlow(now=Date.now()) {
  const state=randomBytes(32).toString('base64url'),verifier=randomBytes(32).toString('base64url');
  const payload=Buffer.from(JSON.stringify({state,verifier,exp:now+600000})).toString('base64url');
  return {state,verifier,challenge:createHash('sha256').update(verifier).digest('base64url'),token:payload+'.'+sign(payload,'oauth')};
}
export function verifyFlow(req,state,now=Date.now()) {
  if(!ready()||typeof state!=='string') return null;
  const parts=getCookie(req,FLOW).split('.');
  if(parts.length!==2||parts[0].length>2048||!equal(parts[1],sign(parts[0],'oauth')))return null;
  try {
    const p=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));
    return Number.isSafeInteger(p.exp)&&p.exp>now&&p.exp-now<=600000&&equal(p.state,state)&&/^[A-Za-z0-9_-]{43}$/.test(p.verifier)?p:null;
  } catch {return null;}
}
export function sameOrigin(req) {return req.headers.origin===ORIGIN && (!req.headers['sec-fetch-site']||req.headers['sec-fetch-site']==='same-origin');}
export function go(res,path) {res.statusCode=303;res.setHeader('Location',ORIGIN+path);res.end();}
