import { CALLBACK, FLOW, SESSION, OWNER_ID, SESSION_SECONDS, cookie, issueSession, verifyFlow, noStore, ready, go } from '../src/lib/admin-auth.mjs';
export default async function handler(req:any,res:any) {
  noStore(res);
  if(req.method!=='GET')return res.status(405).end();
  if(req.headers.host!=='www.vierdaagselogeren.nl'||!ready())return res.status(503).send('Beheer is tijdelijk niet beschikbaar.');
  res.setHeader('Set-Cookie',cookie(FLOW,'',0));
  const {code,state}=req.query||{};
  const flow=verifyFlow(req,state);
  if(!flow||typeof code!=='string'||code.length>1024||!code||!process.env.OAUTH_GITHUB_CLIENT_ID||!process.env.OAUTH_GITHUB_CLIENT_SECRET)return go(res,'/admin/?login=failed');
  try {
    const response=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000),body:JSON.stringify({client_id:process.env.OAUTH_GITHUB_CLIENT_ID,client_secret:process.env.OAUTH_GITHUB_CLIENT_SECRET,code,redirect_uri:CALLBACK,code_verifier:flow.verifier})});
    if(!response.ok)return go(res,'/admin/?login=failed');
    const result=await response.json();
    if(typeof result.access_token!=='string'||!result.access_token)return go(res,'/admin/?login=failed');
    const userResponse=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+result.access_token,Accept:'application/vnd.github+json','User-Agent':'Vierdaagse-Logeren-Admin','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!userResponse.ok)return go(res,'/admin/?login=failed');
    const user=await userResponse.json();
    if(user.id!==OWNER_ID)return go(res,'/admin/?login=denied');
    // No GitHub token is returned to the browser or retained.
    res.setHeader('Set-Cookie',[cookie(FLOW,'',0),cookie(SESSION,issueSession(),SESSION_SECONDS)]);
    return go(res,'/admin/');
  } catch {
    return go(res,'/admin/?login=failed');
  }
}
