import { CALLBACK, FLOW, SESSION, OWNER_ID, SESSION_SECONDS, cookie, issueSession, verifyFlow, noStore, ready, go } from '../src/lib/admin-auth.mjs';
import { inspectLoginLock, noteFailedLogin, recordLoginEvent } from '../src/lib/admin-login-guard.mjs';

async function fail(req:any,res:any,reason:'failed'|'denied'|'locked') {
  try { await noteFailedLogin(req); } catch { /* Deur blijft dicht. */ }
  return go(res,'/admin/?login='+reason);
}

export default async function handler(req:any,res:any) {
  noStore(res);
  if(req.method!=='GET')return res.status(405).end();
  if(req.headers.host!=='www.vierdaagselogeren.nl'||!ready())return res.status(503).send('Beheer is tijdelijk niet beschikbaar.');
  res.setHeader('Set-Cookie',cookie(FLOW,'',0));
  try {
    const gate=await inspectLoginLock(req);
    if(gate.locked){
      try { await recordLoginEvent(req,'blocked'); } catch {}
      return go(res,'/admin/?login=locked');
    }
  } catch {
    return res.status(503).send('Beheer is tijdelijk niet beschikbaar.');
  }
  const {code,state}=req.query||{};
  const flow=verifyFlow(req,state);
  if(!flow||typeof code!=='string'||code.length>1024||!code||!process.env.OAUTH_GITHUB_CLIENT_ID||!process.env.OAUTH_GITHUB_CLIENT_SECRET)return fail(req,res,'failed');
  try {
    const response=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000),body:JSON.stringify({client_id:process.env.OAUTH_GITHUB_CLIENT_ID,client_secret:process.env.OAUTH_GITHUB_CLIENT_SECRET,code,redirect_uri:CALLBACK,code_verifier:flow.verifier})});
    if(!response.ok)return fail(req,res,'failed');
    const result=await response.json();
    if(typeof result.access_token!=='string'||!result.access_token)return fail(req,res,'failed');
    const userResponse=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+result.access_token,Accept:'application/vnd.github+json','User-Agent':'Vierdaagse-Logeren-Admin','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!userResponse.ok)return fail(req,res,'failed');
    const user=await userResponse.json();
    if(user.id!==OWNER_ID)return fail(req,res,'denied');
    try { await recordLoginEvent(req,'success'); } catch { return res.status(503).send('Beheer is tijdelijk niet beschikbaar.'); }
    // No GitHub token is returned to the browser or retained.
    res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,issueSession(),SESSION_SECONDS)]);
    return go(res,'/admin/');
  } catch {
    return fail(req,res,'failed');
  }
}
