import { unifiedConfigured, inspectUnifiedPublicationQuota } from '../packages/social-engine/src/instagram-unified.mjs';

// Explicit CLI check, or an automatic read-only check on Vercel Preview when
// the owner has provisioned META_UNIFIED_ACCESS_TOKEN. Never run on production.
const previewBuild = process.argv.includes('--preview-build');
if (previewBuild && (process.env.VERCEL_ENV !== 'preview' || !unifiedConfigured())) {
  console.log('Unified Login: previewcontrole overgeslagen.');
} else if (process.env.VERCEL_ENV === 'production') {
  console.log('Unified Login: productiecontrole geblokkeerd.');
  process.exitCode = 1;
} else {
  const result = await inspectUnifiedPublicationQuota();
  // Only print the professional account ID, quota and allowlisted status.
  // Never emit tokens, business portfolio IDs, API URLs or raw error bodies.
  if(result.connected) {
    console.log('Unified Login: @vierdaagselogeren gecontroleerd. Publicaties staan uit.');
    console.log('Unified Login: Instagram-account-ID '+result.accountId+'.');
    console.log('Unified Login: publicatiequotum '+result.status+(result.quota?' ('+result.quota.used+'/'+result.quota.limit+')':'')+'.');
  } else console.log('Unified Login: '+result.status+'. Geen publicatie uitgevoerd.');
  if (result.status !== 'quota_available') process.exitCode=1;
}
