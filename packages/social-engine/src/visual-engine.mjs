/** Social Visual Engine V2.
 *  Deterministic Sharp compositions with official brand fonts and the official logo file.
 *  No bitmap fallback. A failed render or quality gate blocks approval.
 */

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

export const VISUAL_ENGINE_VERSION = 'v2.0.0';

const COLORS = Object.freeze({
  deep: '#04342c',
  teal: '#0f6e56',
  sand: '#f5efe1',
  orange: '#ef9f27',
  white: '#ffffff',
});

const FONT_HEAD = fileURLToPath(new URL('../fonts/Fredoka-SemiBold.ttf', import.meta.url));
const FONT_BODY = fileURLToPath(new URL('../fonts/Inter-Regular.ttf', import.meta.url));
const FONT_BODY_STRONG = fileURLToPath(new URL('../fonts/Inter-SemiBold.ttf', import.meta.url));

const FORMAT = Object.freeze({
  '1080x1350': { marginX: 72, marginTop: 56, marginBottom: 168, headline: 68, support: 30, cta: 28 },
  '1080x1080': { marginX: 68, marginTop: 48, marginBottom: 112, headline: 60, support: 28, cta: 26 },
  '1200x630': { marginX: 56, marginTop: 40, marginBottom: 44, headline: 48, support: 24, cta: 22 },
});

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatKey(width, height) {
  return `${width}x${height}`;
}

function luminance(r, g, b) {
  const lin = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(a, b) {
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function hexLuminance(hex) {
  const value = hex.replace('#', '');
  return luminance(
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  );
}

function readCmap(fontPath) {
  const buffer = readFileSync(fontPath);
  const tables = buffer.readUInt16BE(4);
  let cmapOffset = 0;
  for (let i = 0; i < tables; i += 1) {
    const entry = 12 + i * 16;
    if (buffer.subarray(entry, entry + 4).toString('ascii') === 'cmap') cmapOffset = buffer.readUInt32BE(entry + 8);
  }
  if (!cmapOffset) throw new Error('Font mist een cmap.');
  const count = buffer.readUInt16BE(cmapOffset + 2);
  let format4 = 0;
  for (let i = 0; i < count; i += 1) {
    const record = cmapOffset + 4 + i * 8;
    const platform = buffer.readUInt16BE(record);
    const encoding = buffer.readUInt16BE(record + 2);
    const offset = cmapOffset + buffer.readUInt32BE(record + 4);
    if ((platform === 3 && (encoding === 1 || encoding === 10)) || (platform === 0 && encoding <= 4)) {
      if (buffer.readUInt16BE(offset) === 4) format4 = offset;
    }
  }
  if (!format4) throw new Error('Font mist Unicode-glyphs.');
  const segCount = buffer.readUInt16BE(format4 + 6) / 2;
  const endCodes = format4 + 14;
  const startCodes = endCodes + segCount * 2 + 2;
  const idDelta = startCodes + segCount * 2;
  const idRangeOffset = idDelta + segCount * 2;
  return (code) => {
    for (let i = 0; i < segCount; i += 1) {
      const end = buffer.readUInt16BE(endCodes + i * 2);
      const start = buffer.readUInt16BE(startCodes + i * 2);
      if (code < start || code > end) continue;
      const delta = buffer.readInt16BE(idDelta + i * 2);
      const range = buffer.readUInt16BE(idRangeOffset + i * 2);
      if (range === 0) return ((code + delta) & 0xffff) !== 0;
      const glyphOffset = idRangeOffset + i * 2 + range + (code - start) * 2;
      const glyph = buffer.readUInt16BE(glyphOffset);
      return glyph !== 0 && ((glyph + delta) & 0xffff) !== 0;
    }
    return false;
  };
}

const glyphCache = new Map();

function missingGlyphs(text, fontPath) {
  if (!glyphCache.has(fontPath)) glyphCache.set(fontPath, readCmap(fontPath));
  const has = glyphCache.get(fontPath);
  const missing = [];
  for (const char of String(text || '')) {
    if (char === '\n' || char === ' ') continue;
    if (!has(char.codePointAt(0))) missing.push(char);
  }
  return [...new Set(missing)];
}

export function compactHeadline(text, max = 52) {
  const clean = String(text || '').replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();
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

export function shortCta(audience) {
  if (audience === 'provider') return 'Bied je slaapplek aan';
  if (audience === 'informative') return 'Lees verder op de site';
  return 'Vergelijk campings';
}

async function renderTextBlock({ text, fontfile, size, color, width, maxLines }) {
  const missing = missingGlyphs(text, fontfile);
  if (missing.length) {
    const error = new Error(`Ontbrekende glyphs: ${missing.join(' ')}`);
    error.code = 'GLYPH';
    throw error;
  }
  let fontSize = size;
  let image;
  let meta;
  while (fontSize >= Math.max(22, size - 16)) {
    const markup = `<span foreground="${color}" font="VL ${fontSize}">${escapeXml(text)}</span>`;
    image = await sharp({
      text: {
        text: markup,
        fontfile,
        rgba: true,
        dpi: 72,
        width,
        align: 'left',
        wrap: 'word',
      },
    }).png().toBuffer();
    meta = await sharp(image).metadata();
    const lines = Math.max(1, Math.round(meta.height / (fontSize * 1.22)));
    if (meta.width <= width + 2 && lines <= maxLines) {
      return { buffer: image, width: meta.width, height: meta.height, fontSize, lines };
    }
    fontSize -= 2;
  }
  const error = new Error('Tekst past niet binnen de beschikbare ruimte.');
  error.code = 'OVERFLOW';
  throw error;
}

function cropWindow(srcW, srcH, dstW, dstH, focusX, focusY) {
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;
  let width = srcW;
  let height = srcH;
  if (srcRatio > dstRatio) width = Math.round(srcH * dstRatio);
  else height = Math.round(srcW / dstRatio);
  width = clamp(width, 1, srcW);
  height = clamp(height, 1, srcH);
  const left = clamp(Math.round(focusX * srcW - width / 2), 0, srcW - width);
  const top = clamp(Math.round(focusY * srcH - height / 2), 0, srcH - height);
  return { left, top, width, height };
}

async function sampleContrast(buffer, region, textHex) {
  const { data, info } = await sharp(buffer)
    .extract({
      left: clamp(Math.round(region.left), 0, region.maxW - 1),
      top: clamp(Math.round(region.top), 0, region.maxH - 1),
      width: Math.max(1, Math.min(Math.round(region.width), region.maxW - Math.round(region.left))),
      height: Math.max(1, Math.min(Math.round(region.height), region.maxH - Math.round(region.top))),
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) sum += luminance(data[i], data[i + 1], data[i + 2]);
  return contrastRatio(sum / pixels, hexLuminance(textHex));
}

async function regionVariance(buffer, region) {
  const { data, info } = await sharp(buffer)
    .extract(region)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let sumSq = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    const value = (data[i] + data[i + 1] + data[i + 2]) / 3;
    sum += value;
    sumSq += value * value;
  }
  const mean = sum / pixels;
  return sumSq / pixels - mean * mean;
}

function overlaySvg(width, height, kind, layout) {
  if (kind === 'walker') {
    if (layout.landscape) {
      return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="0.92"/>
            <stop offset="0.42" stop-color="${COLORS.deep}" stop-opacity="0.62"/>
            <stop offset="0.68" stop-color="${COLORS.deep}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#g)"/>
        <rect x="${layout.textX}" y="${layout.accentY}" width="64" height="6" rx="3" fill="${COLORS.orange}"/>
      </svg>`);
    }
    return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="0.9"/>
          <stop offset="0.28" stop-color="${COLORS.deep}" stop-opacity="0.62"/>
          <stop offset="0.48" stop-color="${COLORS.deep}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#g)"/>
      <rect x="${layout.textX}" y="${layout.accentY}" width="72" height="6" rx="3" fill="${COLORS.orange}"/>
    </svg>`);
  }
  if (kind === 'provider') {
    if (layout.landscape) {
      return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${layout.panelW}" height="${height}" fill="${COLORS.sand}"/>
        <rect x="${layout.panelW}" y="0" width="8" height="${height}" fill="${COLORS.orange}"/>
      </svg>`);
    }
    return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="${layout.panelY}" width="${width}" height="${height - layout.panelY}" fill="${COLORS.sand}"/>
      <rect x="0" y="${layout.panelY}" width="${width}" height="8" fill="${COLORS.orange}"/>
    </svg>`);
  }
  if (layout.landscape) {
    return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${layout.panelW}" height="${height}" fill="${COLORS.deep}"/>
      <rect x="${layout.marginX}" y="${layout.accentY}" width="64" height="6" rx="3" fill="${COLORS.orange}"/>
    </svg>`);
  }
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="0.22"/>
        <stop offset="0.42" stop-color="${COLORS.deep}" stop-opacity="0.12"/>
        <stop offset="1" stop-color="${COLORS.deep}" stop-opacity="0.94"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#g)"/>
    <rect x="${layout.marginX}" y="${layout.accentY}" width="72" height="6" rx="3" fill="${COLORS.orange}"/>
  </svg>`);
}

function layoutFor(kind, width, height) {
  const spec = FORMAT[formatKey(width, height)];
  if (!spec) throw new Error('Onbekend formaat.');
  const landscape = width > height;
  const marginX = spec.marginX;
  if (kind === 'provider' && landscape) {
    return {
      ...spec,
      landscape,
      marginX,
      panelW: 500,
      textX: marginX,
      textW: 500 - marginX * 2,
      photoLeft: 508,
      accentY: 0,
      logoOnSand: true,
    };
  }
  if (kind === 'provider') {
    const panelY = Math.round(height * (height === 1080 ? 0.68 : 0.7));
    return {
      ...spec,
      landscape,
      marginX,
      panelY,
      textX: marginX,
      textW: width - marginX * 2,
      photoHeight: panelY,
      logoOnSand: false,
    };
  }
  if ((kind === 'informative' || kind === 'walker') && landscape) {
    return {
      ...spec,
      landscape,
      marginX,
      panelW: kind === 'informative' ? 560 : 0,
      textX: marginX,
      textW: kind === 'informative' ? 560 - marginX * 2 : Math.round(width * 0.52),
      photoLeft: kind === 'informative' ? 560 : 0,
      accentY: spec.marginTop + 108,
      logoOnSand: false,
    };
  }
  return {
    ...spec,
    landscape,
    marginX,
    textX: marginX,
    textW: width - marginX * 2,
    accentY: height - spec.marginBottom - (kind === 'informative' ? 280 : 250),
    logoOnSand: false,
  };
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
  if (errors.length) {
    return { ok: false, errors, engine: VISUAL_ENGINE_VERSION, width, height, kind };
  }

  const focusX = clamp(Number(payload.focusX ?? 0.5), 0, 1);
  const focusY = clamp(Number(payload.focusY ?? 0.5), 0, 1);
  const layout = layoutFor(kind, width, height);
  const headline = compactHeadline(payload.headline, layout.landscape ? 42 : 54);
  const support = String(payload.support || '').replace(/\s+/g, ' ').trim();
  const cta = String(payload.cta || shortCta(payload.audience)).trim();
  const textColor = kind === 'provider' ? COLORS.deep : COLORS.sand;
  const ctaColor = kind === 'provider' ? COLORS.teal : COLORS.orange;
  const headlineBlock = await renderTextBlock({
    text: headline,
    fontfile: FONT_HEAD,
    size: layout.headline,
    color: textColor,
    width: layout.textW,
    maxLines: 3,
  });
  const supportBlock = support
    ? await renderTextBlock({
      text: support,
      fontfile: FONT_BODY,
      size: layout.support,
      color: textColor,
      width: layout.textW,
      maxLines: 2,
    })
    : null;
  const ctaBlock = await renderTextBlock({
    text: cta,
    fontfile: FONT_BODY_STRONG,
    size: layout.cta,
    color: ctaColor,
    width: layout.textW,
    maxLines: 1,
  });
  const textStack = headlineBlock.height + (supportBlock ? supportBlock.height + 16 : 0) + 22 + ctaBlock.height;
  if (kind === 'provider' && !layout.landscape) {
    layout.panelY = Math.max(Math.round(height * 0.62), height - 56 - textStack - 28);
    layout.photoHeight = layout.panelY;
  }
  const landscapePanel = layout.landscape && layout.photoLeft;
  const photoBox = landscapePanel
    ? { width: width - layout.photoLeft, height }
    : kind === 'provider' && !layout.landscape
      ? { width, height: layout.photoHeight }
      : { width, height };
  const crop = cropWindow(photo.width, photo.height, photoBox.width, photoBox.height, focusX, focusY);
  const scale = Math.max(photoBox.width / crop.width, photoBox.height / crop.height);
  if (scale > 1.36) {
    return {
      ok: false,
      errors: ['Uitsnede vraagt te veel vergroting. Lever een grotere foto aan.'],
      engine: VISUAL_ENGINE_VERSION,
      width,
      height,
      kind,
      crop,
      scale,
    };
  }

  const photoBuffer = await sharp(payload.photo)
    .rotate()
    .extract(crop)
    .resize(photoBox.width, photoBox.height, { fit: 'fill' })
    .toBuffer();

  let canvas = sharp({
    create: { width, height, channels: 3, background: kind === 'provider' ? COLORS.sand : COLORS.deep },
  });
  const composites = [];
  if (landscapePanel) composites.push({ input: photoBuffer, left: layout.photoLeft, top: 0 });
  else composites.push({ input: photoBuffer, left: 0, top: 0 });

  const logoMeta = await sharp(payload.logo).metadata();
  const logoW = layout.landscape ? 210 : 268;
  const logoH = Math.round(logoMeta.height * (logoW / logoMeta.width));
  const logoBuf = await sharp(payload.logo).resize(logoW, logoH, { fit: 'fill' }).png().toBuffer();
  const logoLeft = layout.marginX;
  const logoTop = layout.marginTop;
  const platePad = 14;
  const plate = Buffer.from(`<svg width="${logoW + platePad * 2}" height="${logoH + platePad * 2}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" rx="16" fill="${COLORS.sand}" fill-opacity="0.94"/>
  </svg>`);
  let textTop;
  if (kind === 'provider' && !layout.landscape) textTop = layout.panelY + 36;
  else if (layout.landscape) textTop = logoTop + logoH + 36;
  else textTop = layout.accentY + 28;

  let headlineTop = textTop;
  let supportTop = headlineTop + headlineBlock.height + (supportBlock ? 16 : 0);
  let ctaTop = (supportBlock ? supportTop + supportBlock.height : headlineTop + headlineBlock.height) + 22;
  let textBottom = ctaTop + ctaBlock.height;
  const safeLimit = height - Math.min(layout.marginBottom, 96);
  if (textBottom > safeLimit) {
    const shift = textBottom - safeLimit;
    const floor = logoTop + logoH + 24;
    if (kind !== 'provider' && headlineTop - shift >= floor) {
      headlineTop -= shift;
      supportTop -= shift;
      ctaTop -= shift;
      textBottom -= shift;
      if (!layout.landscape && kind !== 'provider') layout.accentY = Math.max(logoTop + logoH + 16, layout.accentY - shift);
    }
  }
  if (textBottom > height - 48) {
    return {
      ok: false,
      errors: ['Tekst valt buiten de veilige marge.'],
      engine: VISUAL_ENGINE_VERSION,
      width,
      height,
      kind,
    };
  }

  composites.push({ input: overlaySvg(width, height, kind, layout), left: 0, top: 0 });
  composites.push({ input: plate, left: logoLeft - platePad, top: logoTop - platePad });
  composites.push({ input: logoBuf, left: logoLeft, top: logoTop });
  composites.push({ input: headlineBlock.buffer, left: layout.textX, top: headlineTop });
  if (supportBlock) composites.push({ input: supportBlock.buffer, left: layout.textX, top: supportTop });
  composites.push({ input: ctaBlock.buffer, left: layout.textX, top: ctaTop });

  const composed = await canvas.composite(composites).png().toBuffer();
  const background = await sharp({
    create: { width, height, channels: 3, background: kind === 'provider' ? COLORS.sand : COLORS.deep },
  }).composite(composites.filter((item) => item.input !== headlineBlock.buffer && item.input !== supportBlock?.buffer && item.input !== ctaBlock.buffer)).png().toBuffer();

  const headlineContrast = await sampleContrast(background, {
    left: layout.textX,
    top: headlineTop,
    width: Math.min(headlineBlock.width, layout.textW),
    height: headlineBlock.height,
    maxW: width,
    maxH: height,
  }, textColor);

  const photoRegion = landscapePanel
    ? { left: layout.photoLeft + 8, top: 8, width: Math.max(8, width - layout.photoLeft - 16), height: Math.min(180, height - 16) }
    : { left: 8, top: Math.min(height - 40, logoTop + logoH + 24), width: Math.min(220, width - 16), height: 80 };
  const photoVariance = await regionVariance(composed, photoRegion);
  const sourceVariance = await regionVariance(
    await sharp(payload.photo).rotate().resize(320, 320, { fit: 'inside' }).png().toBuffer(),
    { left: 0, top: 0, width: 40, height: 40 },
  );

  const logoCheck = await sharp(composed)
    .extract({ left: logoLeft, top: logoTop, width: logoW, height: logoH })
    .removeAlpha()
    .raw()
    .toBuffer();
  const official = await sharp(payload.logo).resize(logoW, logoH, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
  let logoDiff = 0;
  let samples = 0;
  for (let px = 0; px < logoW * logoH; px += 4) {
    const i = px * 4;
    const p = px * 3;
    if (official[i + 3] < 200) continue;
    logoDiff += Math.abs(logoCheck[p] - official[i]) + Math.abs(logoCheck[p + 1] - official[i + 1]) + Math.abs(logoCheck[p + 2] - official[i + 2]);
    samples += 1;
  }
  const logoScore = samples ? logoDiff / samples : 999;
  const aspect = logoW / logoH;
  const officialAspect = logoMeta.width / logoMeta.height;

  const gateErrors = [];
  const outMeta = await sharp(composed).metadata();
  if (outMeta.width !== width || outMeta.height !== height) gateErrors.push('Afbeelding heeft niet het gekozen formaat.');
  if (headlineContrast < 4.5) gateErrors.push(`Contrast is te laag (${headlineContrast.toFixed(2)}).`);
  if (Math.abs(aspect - officialAspect) > 0.02) gateErrors.push('Logo is vervormd.');
  if (logoScore > 48) gateErrors.push('Officieel logo is niet herkenbaar terug te vinden.');
  if (sourceVariance > 40 && photoVariance < 18) gateErrors.push('De originele foto is niet zichtbaar verwerkt.');
  if (headlineBlock.width > layout.textW + 2) gateErrors.push('Headline valt buiten de tekstbreedte.');

  const gate = {
    ok: gateErrors.length === 0,
    errors: gateErrors,
    engine: VISUAL_ENGINE_VERSION,
    kind,
    width,
    height,
    crop,
    scale: Number(scale.toFixed(3)),
    focusX,
    focusY,
    headline,
    support,
    cta,
    headlineContrast: Number(headlineContrast.toFixed(2)),
    logoScore: Number(logoScore.toFixed(2)),
    photoVariance: Number(photoVariance.toFixed(1)),
    textBottom,
    safeBottom: height - layout.marginBottom,
  };
  await sharp(composed).png().toFile(payload.out);
  return gate;
}
