// Edge-compatible; only called by the five public form endpoints.
const scopes = new Set(['signup','contact','lead','alert','location']);
const encoder = new TextEncoder();
const json = (error, status, seconds) => new Response(JSON.stringify({error}), {
  status, headers: {'Content-Type':'application/json','Cache-Control':'no-store','Retry-After':String(seconds)}
});
export async function publicFormGate(request, scope) {
  const mode = process.env.VIERDAAGSE_FORM_LIMIT_MODE;
  if (mode !== 'observe' && mode !== 'enforce') return null;
  try {
    if (!scopes.has(scope)) throw new Error('invalid_scope');
    const base = process.env.VIERDAAGSE_DB_URL;
    const key = process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
    const admin = process.env.VIERDAAGSE_ADMIN_DB_KEY;
    if (!base || !key || !admin) throw new Error('unavailable');
    const ip = (request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || '').split(',')[0].trim().toLowerCase();
    if (!ip || ip.length > 64 || !/^[0-9a-f:.]+$/.test(ip)) throw new Error('missing_ip');
    const hmac = await crypto.subtle.importKey('raw', encoder.encode(admin), {name:'HMAC', hash:'SHA-256'}, false, ['sign']);
    const hash = [...new Uint8Array(await crypto.subtle.sign('HMAC',hmac,encoder.encode('vierdaagse-form-limit-v1\0'+ip)))].map(b=>b.toString(16).padStart(2,'0')).join('');
    const response = await fetch(base.replace(/\/$/,'')+'/rest/v1/rpc/vierdaagse_form_limit_take', {
      method:'POST', headers:{apikey:key,'x-vierdaagse-admin-key':admin,'Content-Type':'application/json',...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})},
      body:JSON.stringify({p_scope:scope,p_ip_hash:hash}), redirect:'error',signal:AbortSignal.timeout(2500)
    });
    if(!response.ok) throw new Error('unavailable');
    const data = await response.json();
    if(typeof data?.allowed !== 'boolean' || !Number.isInteger(data.retry_after) || data.retry_after < 1 || data.retry_after > 600) throw new Error('bad_result');
    if(data.allowed) return null;
    console.info('public_form_rate_limit', scope);
    return mode === 'enforce' ? json('Te veel verzoeken. Probeer het later opnieuw.',429,data.retry_after) : null;
  } catch {
    console.warn('public_form_rate_limit_unavailable',scope);
    return mode === 'enforce' ? json('Formulier is tijdelijk niet beschikbaar. Probeer het later opnieuw.',503,60) : null;
  }
}
