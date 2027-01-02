/** Social Visual Engine V2.2.
 *  Cinematic is the primary social template. Editorial is the informative template.
 *  No bitmap fallback. A failed render or quality gate blocks approval.
 */

import { existsSync } from 'node:fs';
import { missingGlyphs } from './font-glyphs.mjs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { renderTemplate, TEMPLATE_ENGINE_VERSION } from './preview-variants.mjs';

export const VISUAL_ENGINE_VERSION = TEMPLATE_ENGINE_VERSION;

const FONT_HEAD = fileURLToPath(new URL('../fonts/Fredoka-SemiBold.ttf', import.meta.url));
const FONT_BODY_STRONG = fileURLToPath(new URL('../fonts/Inter-SemiBold.ttf', import.meta.url));

export function compactHeadline(text, max = 52) {
  const lines = String(text || '').split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (lines.length > 1) return lines.slice(0, 3).join('\n');
  const clean = lines[0] || '';
  if (clean.length <= max) return clean;
  const words = clean.split(' ');
  let out = '';
  for (const word of words) {
    const next = out ? `${out} ${word}` : word;
    if (next.length > max) break;
    out = next;
  }
  const dangling = new Set(['voor', 'van', 'de', 'het', 'een', 'bij', 'en', 'op', 'met', 'the', 'a', 'for', 'und', 'der', 'die', 'das']);
  const parts = (out || words[0]).split(' ');
  while (parts.length > 2 && dangling.has(parts[parts.length - 1].toLowerCase())) parts.pop();
  return parts.join(' ');
}

export function shortCta(audience, language = 'nl') {
  if (audience === 'provider') return language === 'en' ? 'List your stay' : language === 'de' ? 'Unterkunft anmelden' : 'Meld je accommodatie aan';
  if (audience === 'informative') return language === 'en' ? 'Read the tips' : language === 'de' ? 'Lies die Tipps' : 'Lees de tips';
  return language === 'en' ? 'Find your stay' : language === 'de' ? 'Finde deine Unterkunft' : 'Vind jouw verblijf';
}

export async function inspectPhoto(path) {
  if (!path || !existsSync(path)) throw new Error('Fotobestand ontbreekt.');
  const image = sharp(path, { failOn: 'error' }).rotate();
  const meta = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error('Bestandstype wordt niet ondersteund.');
  const width = meta.autoOrient?.width || meta.width;
  const height = meta.autoOrient?.height || meta.height;
  if (!width || !height) throw new Error('Afmetingen ontbreken.');
  return { width, height, format: meta.format };
}

export async function renderSocialVisual(payload) {
  const width = Number(payload.width);
  const height = Number(payload.height);
  const kind = payload.template === 'informative' || payload.audience === 'informative'
    ? 'informative'
    : payload.audience === 'provider' ? 'provider' : 'walker';
  const errors = [];
  if (payload.rightsConfirmed !== true) errors.push('Fotorechten zijn niet bevestigd.');
  if (!payload.logo || !existsSync(payload.logo)) errors.push('Officieel logo ontbreekt.');
  let photo;
  try {
    photo = await inspectPhoto(payload.photo);
  } catch (error) {
    errors.push(error instanceof Error ? error.message : 'Foto is onleesbaar.');
  }
  if (photo && Math.min(photo.width, photo.height) < 1000) {
    errors.push('Foto is te klein voor een scherpe uitsnede.');
  }
  const headline = compactHeadline(payload.headline, width > height ? 42 : 54);
  const cta = String(payload.cta || shortCta(payload.audience)).trim();
  const missing = [...missingGlyphs(headline, FONT_HEAD), ...missingGlyphs(cta, FONT_BODY_STRONG)];
  if (missing.length) errors.push(`Ontbrekende glyphs: ${missing.join(' ')}`);
  if (errors.length) {
    return { ok: false, errors, engine: VISUAL_ENGINE_VERSION, width, height, kind };
  }

  try {
    return await renderTemplate({
      ...payload,
      width,
      height,
      headline,
      cta,
      variant: payload.variant || (kind === 'informative' ? 'editorial' : 'cinematic'),
    });
  } catch (error) {
    return {
      ok: false,
      errors: error.gate?.errors || [error instanceof Error ? error.message : 'Rendering mislukt.'],
      engine: VISUAL_ENGINE_VERSION,
      width,
      height,
      kind,
    };
  }
}
