import { createHash } from 'node:crypto';

// Content-addressed private storage. No project-wide service role is used.
const PREFIX = 'storage:v1:';
const BUCKET = 'vierdaagse-social-media';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const isHash = value => /^[a-f0-9]{64}$/.test(value);
let session;
let signingIn;

export function storagePointer(payload) {
  if (typeof payload !== 'string' || !payload.startsWith(PREFIX)) return null;
  const digest = payload.slice(PREFIX.length);
  if (!isHash(digest)) throw new Error('Ongeldige media-opslagverwijzing.');
  return digest;
}

function config() {
  const url = String(process.env.VIERDAAGSE_DB_URL || '').replace(/\/$/, '');
  const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  const email = process.env.VIERDAAGSE_STORAGE_EMAIL;
  const password = process.env.VIERDAAGSE_STORAGE_PASSWORD;
  if (!url || !key || !email || !password) throw new Error('Privémedia-opslag is niet geconfigureerd.');
  if (new URL(url).protocol !== 'https:') throw new Error('Privémedia-opslag vereist HTTPS.');
  return { url,key,email,password };
}

async function token() {
  if (session?.until > Date.now()+60000) return session.token;
  if (!signingIn) signingIn = (async () => {
    const {url,key,email,password} = config();
    const response = await fetch(url+'/auth/v1/token?grant_type=password', {
      method:'POST', headers:{apikey:key,'Content-Type':'application/json'},
      body:JSON.stringify({email,password}),redirect:'error',signal:AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error('Aanmelden bij privémedia-opslag mislukt.');
    const data = await response.json();
    if (!data.access_token || !Number.isFinite(data.expires_in)) throw new Error('Ongeldige opslagsessie.');
    session = {token:data.access_token,until:Date.now()+data.expires_in*1000};
    return session.token;
  })().finally(() => { signingIn = undefined; });
  return signingIn;
}

async function storageFetch(digest, {bytes,mime}={}) {
  if (!isHash(digest)) throw new Error('Ongeldig media-object.');
  const {url,key} = config();
  const access = await token();
  const path = '/storage/v1/object/' + (bytes ? '' : 'authenticated/') + BUCKET + '/objects/' + digest;
  return fetch(url+path,{
    method:bytes ? 'POST' : 'GET',
    headers:{apikey:key,Authorization:'Bearer '+access,...(bytes?{'Content-Type':mime||'application/octet-stream','x-upsert':'false'}:{})},
    body:bytes,redirect:'error',signal:AbortSignal.timeout(30000)
  });
}

export async function downloadObject(digest) {
  const response = await storageFetch(digest);
  if (!response.ok) throw new Error('Duurzaam media-object ontbreekt.');
  return Buffer.from(await response.arrayBuffer());
}

export async function uploadObject(digest, bytes, mime) {
  const response = await storageFetch(digest,{bytes,mime});
  // A pre-existing immutable object is acceptable ONLY after byte verification.
  if (!response.ok && response.status!==409 && response.status!==400) throw new Error('Opslaan van media-object mislukt.');
}

export async function mediaBytes(payload,{download=downloadObject}={}) {
  const digest=storagePointer(payload);
  if (!digest) {
    if (typeof payload !== 'string' || !payload) throw new Error('Duurzame media ontbreekt.');
    return Buffer.from(payload,'base64');
  }
  const bytes=Buffer.from(await download(digest));
  if (hash(bytes)!==digest) throw new Error('Media-object is beschadigd.');
  return bytes;
}

export async function mediaPayload(bytes,mime,{enabled=process.env.SOCIAL_MEDIA_OBJECT_WRITES==='1',upload=uploadObject,download=downloadObject}={}) {
  if (!Buffer.isBuffer(bytes)) bytes=Buffer.from(bytes);
  if (!bytes.length) throw new Error('Leeg media-object.');
  if (!enabled) return bytes.toString('base64');
  const digest=hash(bytes);
  await upload(digest,bytes,mime);
  // Never publish a pointer until the private object's content has been verified.
  await mediaBytes(PREFIX+digest,{download});
  return PREFIX+digest;
}
