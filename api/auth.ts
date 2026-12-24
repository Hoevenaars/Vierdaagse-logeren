import { CALLBACK, FLOW, cookie, newFlow, noStore, ready, go } from '../src/lib/admin-auth.mjs';
import { inspectLoginLock } from '../src/lib/admin-login-guard.mjs';

export default async function handler(req:any,res:any) {
  noStore(res);
  if(req.method!=='GET')return res.status(405).end();
  if(req.headers.host!=='www.vierdaagselogeren.nl'||!ready()||!process.env.OAUTH_GITHUB_CLIENT_ID||!process.env.OAUTH_GITHUB_CLIENT_SECRET)return res.status(503).send('Beheer is tijdelijk niet beschikbaar.');
  try {
    const gate=await inspectLoginLock(req);
    if(gate.locked)return go(res,'/admin/?login=locked');
  } catch {
    return res.status(503).send('Beheer is tijdelijk niet beschikbaar.');
  }
  const flow=newFlow();
  res.setHeader('Set-Cookie',cookie(FLOW,flow.token,600));
  const query=new URLSearchParams({client_id:process.env.OAUTH_GITHUB_CLIENT_ID,redirect_uri:CALLBACK,scope:'read:user',state:flow.state,code_challenge:flow.challenge,code_challenge_method:'S256',allow_signup:'false',login:'Hoevenaars'});
  res.writeHead(302,{Location:'https://github.com/login/oauth/authorize?'+query.toString()});
  res.end();
}
