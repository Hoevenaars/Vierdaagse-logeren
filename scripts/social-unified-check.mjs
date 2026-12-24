import { unifiedConfigured, validateUnifiedInstagram } from '../packages/social-engine/src/instagram-unified.mjs';

// Explicit CLI check, or an automatic read-only check on Vercel Preview when
// the owner has provisioned META_UNIFIED_ACCESS_TOKEN. Never run on production.
const previewBuild = process.argv.includes('--preview-build');
if (previewBuild && (process.env.VERCEL_ENV !== 'preview' || !unifiedConfigured())) {
  console.log('Unified Login: previewcontrole overgeslagen.');
} else if (process.env.VERCEL_ENV === 'production') {
  console.log('Unified Login: productiecontrole geblokkeerd.');
  process.exitCode = 1;
} else {
  const result = await validateUnifiedInstagram();
  // Never emit tokens, business IDs, API URLs, raw response/error bodies.
  console.log(result.connected
    ? 'Unified Login: @vierdaagselogeren gecontroleerd. Publicaties staan uit.'
    : 'Unified Login: ' + result.status + '. Geen publicatie uitgevoerd.');
  if (!result.connected) process.exitCode = 1;
}
