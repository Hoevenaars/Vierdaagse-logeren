import { photoRelevance } from './content-quality.mjs';

function tokens(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[^a-z0-9à-ÿ]+/i)
    .filter((part) => part.length > 2);
}

export function scoreMatch(photo, text, audience) {
  const photoTokens = new Set([...(photo.tags || []), ...(photo.categories || []), photo.filename].flatMap(tokens));
  const textTokens = tokens(`${text.body} ${text.audience || ''} ${(text.tags || []).join(' ')}`);
  let score = 0;
  for (const token of textTokens) if (photoTokens.has(token)) score += 3;
  if ((photo.audience || 'general') === audience || photo.audience === 'general' || !photo.audience) score += 2;
  if (photo.rightsStatus === 'owner_supplied' || photo.rightsStatus === 'cleared' || photo.rightsStatus === 'verified') score += 2;
  score -= (photo.useCount || 0) * 4;
  if (photo.orientation === 'portrait' && audience === 'walker') score += 1;
  return score;
}

export function matchPhoto(photos, text, audience, usedIds) {
  const ranked = photos
    .filter((photo) => photo.rightsStatus === 'owner_supplied' || photo.rightsStatus === 'cleared' || photo.rightsStatus === 'verified')
    .map((photo) => ({ photo, score: scoreMatch(photo, text, audience) }))
    .sort((a, b) => b.score - a.score || a.photo.id.localeCompare(b.photo.id));
  const unused = ranked.find((row) => !usedIds.has(row.photo.id));
  return unused || null;
}

export function matchRelevantPhoto(photos, requiredTags, usedIds) {
  const ranked = photos
    .filter((photo) => (photo.rightsStatus === 'owner_supplied' || photo.rightsStatus === 'cleared' || photo.rightsStatus === 'verified') && !usedIds.has(photo.id))
    .map((photo) => ({ photo, relevance: photoRelevance(photo, requiredTags) }))
    .filter((row) => row.relevance.ok)
    .sort((a, b) => b.relevance.score - a.relevance.score || (a.photo.tags || []).length - (b.photo.tags || []).length || (a.photo.useCount || 0) - (b.photo.useCount || 0) || a.photo.id.localeCompare(b.photo.id));
  return ranked[0] || null;
}
