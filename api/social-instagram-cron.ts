import { equal } from '../src/lib/admin-auth.mjs';
import { runScheduledInstagram } from '../packages/social-engine/src/run-unified.mjs';

export default async function handler(req: any,res: any) {
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  const secret=process.env.CRON_SECRET || '';
  if (secret.length<24 || !equal(String(req.headers.authorization || ''),'Bearer '+secret)) return res.status(401).json({error:'Niet beschikbaar.'});
  if (req.method!=='GET' && req.method!=='POST') return res.status(405).end();
  try {return res.status(200).json(await runScheduledInstagram());}
  catch {return res.status(503).json({error:'Instagram-worker geblokkeerd; controleer de wachtrij.'});}
}
