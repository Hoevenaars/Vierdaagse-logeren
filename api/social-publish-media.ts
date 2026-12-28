import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';
import { validMediaSignature, liveUnifiedEnabled } from '../packages/social-engine/src/unified-publisher.mjs';
import { storyAccount } from '../packages/social-engine/src/story-publisher.mjs';
import { digest } from '../packages/social-engine/src/publish-approval.mjs';
import { remoteStoreEnabled } from '../packages/social-engine/src/remote-store.mjs';

export default async function handler(req: any,res: any) {
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Content-Type-Options','nosniff');
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end();
  if (!remoteStoreEnabled() || !liveUnifiedEnabled() || !validMediaSignature(req.query || {},process.env.SOCIAL_PUBLISH_MEDIA_KEY)) return res.status(404).end();
  try {
    const db=createPublishDb();
    const job=await db.get(req.query.job);
    const account = String(req.query.job).startsWith('facebook-story-job:') ? storyAccount('facebook') : process.env.SOCIAL_UNIFIED_ACCOUNT_ID;
    if (!account || !['processing','publishing'].includes(job?.status) || job.accountId!==account) return res.status(404).end();
    const asset=job.assets?.find((a: any)=>a.id===req.query.asset);
    if (!asset) return res.status(404).end();
    const bytes=await db.getAsset(asset.id);
    if (!bytes || digest(bytes)!==asset.hash) return res.status(404).end();
    res.setHeader('Content-Type','image/jpeg');
    res.setHeader('Content-Length',String(bytes.length));
    return res.status(200).end(req.method==='HEAD'?undefined:bytes);
  } catch {return res.status(404).end();}
}
