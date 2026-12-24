/** Deterministic content checks. No paid model calls. */

import { findUnconfirmedClaims } from './copy.mjs';

export function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9à-ÿ]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokens(value) {
  return normalizeText(value).split(' ').filter((part) => part.length > 2);
}

export function similarity(a, b) {
  const left = new Set(tokens(a));
  const right = new Set(tokens(b));
  if (!left.size || !right.size) return normalizeText(a) === normalizeText(b) ? 1 : 0;
  let overlap = 0;
  for (const token of left) if (right.has(token)) overlap += 1;
  return overlap / new Set([...left, ...right]).size;
}

export function nearlySame(a, b) {
  const left = normalizeText(a);
  const right = normalizeText(b);
  if (!left || !right) return false;
  if (left === right) return true;
  return similarity(left, right) >= 0.72;
}

export function photoRelevance(photo, requiredTags = []) {
  const tags = new Set([...(photo?.tags || []), ...(photo?.categories || []), photo?.filename || '']
    .flatMap((value) => tokens(value)));
  const hits = requiredTags.filter((tag) => tags.has(normalizeText(tag)) || [...tags].some((item) => item.includes(normalizeText(tag))));
  return { ok: hits.length > 0, hits, score: hits.length };
}

const ARTIFICIAL = [
  /vraagt om vervoer/i,
  /geeft een eigen ritme/i,
  /begin bij je nachten/i,
  /wandelaars zoeken een plek bij jou/i,
];

export function assessContentQuality(post, context = {}) {
  const errors = [];
  const recent = context.recent || [];
  if (!post.headline || !post.caption) errors.push('Headline of caption ontbreekt.');
  const publicCopy=String(post.caption||'').replace(post.rightsAudit?.attributionRequired ? post.rightsAudit.attributionText||'\0' : '\0','');
  if(/\bBron:\s*https?:\/\//i.test(publicCopy)) errors.push('Interne websitebron hoort niet in de publieke caption.');
  if (ARTIFICIAL.some((pattern) => pattern.test(`${post.headline || ''} ${post.caption || ''}`))) {
    errors.push('Tekst klinkt niet natuurlijk.');
  }
  if (post.audience === 'provider' && /\b(\d+\s+(wandelaars|lopers|aanvragen)|bereik|resultaten|gegarandeerd)\b/i.test(post.caption || '')) {
    errors.push('Aanbiederstekst bevat een onbewezen claim.');
  }
  if (recent.some((item) => item.id !== post.id && nearlySame(item.headline, post.headline))) {
    errors.push('Headline lijkt te veel op een recente post.');
  }
  if (recent.some((item) => item.id !== post.id && nearlySame(item.caption, post.caption))) {
    errors.push('Caption lijkt te veel op een recente post.');
  }
  if (!post.pillar || !post.topicId) errors.push('Contentpijler of onderwerp ontbreekt.');
  if (post.audience !== 'walker' && post.audience !== 'provider') errors.push('Doelgroep is onjuist.');
  if (!post.sources?.length) errors.push('Feitelijke bron ontbreekt.');
  if (!post.cta || !post.visualCta) errors.push('CTA ontbreekt.');
  if (String(post.caption || '').length < 70) errors.push('Caption heeft te weinig inhoudelijke meerwaarde.');
  if (findUnconfirmedClaims(post.caption, `${post.sourceText || ''} ${post.caption || ''}`).some((item) => /prijs|beschikbaarheid|commerci/i.test(item))) {
    errors.push('Caption bevat een onbevestigde claim.');
  }
  if (post.status !== 'needs_media') {
    if (post.format === 'carousel' || post.format === 'graphic') {
      if (!post.sources?.some((source) => source.url || source.text)) errors.push('Interne bronverificatie ontbreekt.');
      if(post.sourcePhotoId){
        if(post.rightsAudit?.status !== 'verified') errors.push('Fotorechten van de cover zijn niet verified.');
        if(post.photoRelevance?.ok !== true) errors.push('Coverfoto is niet relevant voor het onderwerp.');
      }
      if (post.format === 'carousel' && (!post.slides || post.slides.length < 3 || post.slides.length > 5)) {
        errors.push('Een carrousel heeft drie tot vijf slides.');
      }
    } else {
      if (post.rightsAudit?.status !== 'verified') errors.push('Fotorechten zijn niet verified.');
      if (post.photoRelevance?.ok !== true) errors.push('Foto is niet relevant voor het onderwerp.');
    }
    if (post.visualGate?.ok !== true) errors.push('Rendering is niet geslaagd.');
  }
  return { ok: errors.length === 0, errors };
}

