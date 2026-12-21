/** Official Social Visual Templates V2.2.
 *  Cinematic is the primary template for walkers and accommodation providers.
 *  Editorial is the secondary template for informative and educational posts.
 *  Typography, colours, CTA style, logo position and proportions are locked.
 */

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadContentMachineLogo } from '../../../src/lib/brand-assets.mjs';

export const TEMPLATE_ENGINE_VERSION = 'v2.2.0';

const COLORS = Object.freeze({
  deep: '#04342c',
  teal: '#0f6e56',
  sand: '#f5efe1',
  orange: '#ef9f27',
});

const FONT_HEAD = fileURLToPath(new URL('../fonts/Fredoka-SemiBold.ttf', import.meta.url));
const FONT_BODY_STRONG = fileURLToPath(new URL('../fonts/Inter-SemiBold.ttf', import.meta.url));
const DEFAULT_LOGO = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));

const FORMAT = Object.freeze({
  '1080x1350': { marginX: 72, marginTop: 56, safeBottom: 168, logoW: 228, headline: 73, cta: 34, buttonH: 83 },
  '1080x1080': { marginX: 68, marginTop: 48, safeBottom: 112, logoW: 218, headline: 65, cta: 31, buttonH: 75 },
  '1200x630': { marginX: 56, marginTop: 40, safeBottom: 44, logoW: 193, headline: 53, cta: 29, buttonH: 68 },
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

async function renderTextBlock({ text, fontfile, size, color, width, maxLines }) {
  let fontSize = size;
  while (fontSize >= Math.max(20, size - 16)) {
    const markup = `<span foreground="${color}" font="VL ${fontSize}">${escapeXml(text)}</span>`;
    const buffer = await sharp({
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
    const meta = await sharp(buffer).metadata();
    const lines = Math.max(1, Math.round(meta.height / (fontSize * 1.18)));
    if (meta.width <= width + 2 && lines <= maxLines) {
      return { buffer, width: meta.width, height: meta.height, fontSize, lines };
    }
    fontSize -= 2;
  }
  throw new Error(`Tekst past niet: ${text}`);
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

async function regionStats(buffer, region) {
  const { data, info } = await sharp(buffer)
    .extract(region)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let sumSq = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    const value = luminance(data[i], data[i + 1], data[i + 2]);
    sum += value;
    sumSq += value * value;
  }
  const mean = sum / pixels;
  return { mean, variance: sumSq / pixels - mean * mean, pixels };
}

async function sampleContrast(buffer, region, textHex) {
  const stats = await regionStats(buffer, {
    left: clamp(Math.round(region.left), 0, region.maxW - 1),
    top: clamp(Math.round(region.top), 0, region.maxH - 1),
    width: Math.max(1, Math.min(Math.round(region.width), region.maxW - Math.round(region.left))),
    height: Math.max(1, Math.min(Math.round(region.height), region.maxH - Math.round(region.top))),
  });
  return contrastRatio(stats.mean, hexLuminance(textHex));
}

async function preparePhoto(path, box, focusX, focusY) {
  if (!path || !existsSync(path)) throw new Error('Fotobestand ontbreekt.');
  const image = sharp(path, { failOn: 'error' }).rotate();
  const meta = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error('Bestandstype wordt niet ondersteund.');
  const srcW = meta.autoOrient?.width || meta.width;
  const srcH = meta.autoOrient?.height || meta.height;
  if (Math.min(srcW, srcH) < 1000) throw new Error('Foto is te klein voor een scherpe uitsnede.');
  const crop = cropWindow(srcW, srcH, box.width, box.height, focusX, focusY);
  const scale = Math.max(box.width / crop.width, box.height / crop.height);
  if (scale > 1.36) throw new Error('Uitsnede vraagt te veel vergroting.');
  const buffer = await sharp(path)
    .rotate()
    .extract(crop)
    .resize(box.width, box.height, { fit: 'fill', kernel: 'lanczos3' })
    .toBuffer();
  return { buffer, crop, scale, srcW, srcH };
}

async function officialLogo(logoPath, width) {
  loadContentMachineLogo('horizontalPng');
  const source = logoPath && existsSync(logoPath) ? logoPath : DEFAULT_LOGO;
  const meta = await sharp(source).metadata();
  const height = Math.round(meta.height * (width / meta.width));
  const buffer = await sharp(source).resize(width, height, { fit: 'fill' }).png().toBuffer();
  return { buffer, width, height, aspect: width / height, officialAspect: meta.width / meta.height };
}

function logoPlate(logoW, logoH) {
  const pad = 12;
  return {
    pad,
    buffer: Buffer.from(`<svg width="${logoW + pad * 2}" height="${logoH + pad * 2}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" rx="16" fill="${COLORS.sand}" fill-opacity="0.95"/>
    </svg>`),
  };
}

function cinematicOverlay(width, height, bottomOpacity, cover = 0.5, hold = 0.28) {
  const mid = Math.min(0.7, bottomOpacity * 0.88);
  const fade = clamp(cover, 0.42, 0.6);
  const holdAt = clamp(hold, 0.18, fade - 0.08);
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="0.12"/>
        <stop offset="0.14" stop-color="${COLORS.deep}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="bottom" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="${bottomOpacity}"/>
        <stop offset="${holdAt.toFixed(3)}" stop-color="${COLORS.deep}" stop-opacity="${mid}"/>
        <stop offset="${fade.toFixed(3)}" stop-color="${COLORS.deep}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#top)"/>
    <rect width="${width}" height="${height}" fill="url(#bottom)"/>
  </svg>`);
}

function editorialOverlay(width, height, panelY) {
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${panelY}" width="${width}" height="${height - panelY}" fill="${COLORS.sand}"/>
    <rect x="0" y="${panelY}" width="${width}" height="8" fill="${COLORS.orange}"/>
  </svg>`);
}

function ctaButton(width, height) {
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${width}" height="${height}" rx="${Math.round(height / 2)}" fill="${COLORS.orange}"/>
  </svg>`);
}

export function resolveTemplateVariant(payload) {
  if (payload.variant === 'editorial' || payload.variant === 'cinematic') return payload.variant;
  if (payload.template === 'informative' || payload.audience === 'informative' || payload.template === 'editorial') {
    return 'editorial';
  }
  return 'cinematic';
}

export async function renderTemplate(payload) {
  const width = Number(payload.width || 1080);
  const height = Number(payload.height || 1350);
  const spec = FORMAT[`${width}x${height}`];
  if (!spec) throw new Error('Onbekend formaat.');
  const variant = resolveTemplateVariant(payload);
  const cinematic = variant === 'cinematic';
  const headline = String(payload.headline || '').trim();
  const cta = String(payload.cta || '').trim();
  if (!headline || !cta) throw new Error('Headline en CTA zijn verplicht.');

  const textW = width - spec.marginX * 2;
  const logo = await officialLogo(payload.logo, spec.logoW);
  const plate = logoPlate(logo.width, logo.height);
  const textColor = cinematic ? COLORS.sand : COLORS.deep;
  const headlineBlock = await renderTextBlock({
    text: headline,
    fontfile: FONT_HEAD,
    size: spec.headline,
    color: textColor,
    width: textW,
    maxLines: 3,
  });
  const ctaText = await renderTextBlock({
    text: cta,
    fontfile: FONT_BODY_STRONG,
    size: spec.cta,
    color: COLORS.deep,
    width: Math.min(textW - 64, 640),
    maxLines: 1,
  });

  const buttonPadX = 36;
  const buttonW = Math.min(textW, Math.max(260, ctaText.width + buttonPadX * 2));
  const buttonH = spec.buttonH;
  const buttonLeft = spec.marginX;
  const buttonTop = height - spec.safeBottom - buttonH;
  const headlineTop = buttonTop - 32 - headlineBlock.height;
  if (headlineTop < spec.marginTop + logo.height + 28) {
    throw new Error('Tekst valt buiten de veilige marge.');
  }
  if (buttonLeft < spec.marginX || buttonLeft + buttonW > width - spec.marginX) {
    throw new Error('CTA valt buiten de veilige marge.');
  }

  const panelY = cinematic ? height : Math.max(Math.round(height * 0.58), headlineTop - 36);
  const photoBox = cinematic ? { width, height } : { width, height: panelY };
  const photo = await preparePhoto(payload.photo, photoBox, payload.focusX ?? 0.5, payload.focusY ?? 0.48);
  const photoTone = await regionStats(photo.buffer, {
    left: 0,
    top: Math.round(photoBox.height * 0.62),
    width: photoBox.width,
    height: Math.max(8, Math.round(photoBox.height * 0.3)),
  });
  let bottomOpacity = cinematic
    ? clamp(0.34 + photoTone.mean * 0.46, 0.34, 0.78)
    : 0;

  const button = ctaButton(buttonW, buttonH);
  const ctaLeft = buttonLeft + Math.round((buttonW - ctaText.width) / 2);
  const ctaTop = buttonTop + Math.round((buttonH - ctaText.height) / 2);

  const cover = cinematic ? clamp((height - headlineTop + 160) / height, 0.46, 0.6) : 0;
  const hold = cinematic ? clamp((height - (headlineTop + headlineBlock.height) + 24) / height, 0.2, cover - 0.1) : 0;
  async function compose(opacity) {
    const layers = [
      { input: photo.buffer, left: 0, top: 0 },
      { input: cinematic ? cinematicOverlay(width, height, opacity, cover, hold) : editorialOverlay(width, height, panelY), left: 0, top: 0 },
      { input: plate.buffer, left: spec.marginX - plate.pad, top: spec.marginTop - plate.pad },
      { input: logo.buffer, left: spec.marginX, top: spec.marginTop },
      { input: headlineBlock.buffer, left: spec.marginX, top: headlineTop },
      { input: button, left: buttonLeft, top: buttonTop },
      { input: ctaText.buffer, left: ctaLeft, top: ctaTop },
    ];
    const image = await sharp({
      create: { width, height, channels: 3, background: cinematic ? COLORS.deep : COLORS.sand },
    }).composite(layers).png().toBuffer();
    const plateOnly = await sharp({
      create: { width, height, channels: 3, background: cinematic ? COLORS.deep : COLORS.sand },
    }).composite(layers.filter((item) => item.input !== headlineBlock.buffer && item.input !== ctaText.buffer)).png().toBuffer();
    const contrast = await sampleContrast(plateOnly, {
      left: spec.marginX,
      top: headlineTop,
      width: Math.min(headlineBlock.width, textW),
      height: headlineBlock.height,
      maxW: width,
      maxH: height,
    }, textColor);
    return { image, contrast };
  }

  let rendered = await compose(bottomOpacity);
  while (cinematic && rendered.contrast < 4.5 && bottomOpacity < 0.9) {
    bottomOpacity = Math.min(0.9, bottomOpacity + 0.04);
    rendered = await compose(bottomOpacity);
  }
  const composed = rendered.image;
  const headlineContrast = rendered.contrast;
  const ctaContrast = contrastRatio(hexLuminance(COLORS.deep), hexLuminance(COLORS.orange));
  const photoCheck = await regionStats(composed, {
    left: Math.round(width * 0.28),
    top: Math.round(photoBox.height * 0.28),
    width: Math.min(240, width - Math.round(width * 0.28) - 12),
    height: Math.min(90, Math.max(24, photoBox.height - Math.round(photoBox.height * 0.28) - 12)),
  });
  const sourceCheck = await regionStats(photo.buffer, {
    left: 0,
    top: 0,
    width: Math.min(80, photoBox.width),
    height: Math.min(80, photoBox.height),
  });

  const errors = [];
  const meta = await sharp(composed).metadata();
  if (meta.width !== width || meta.height !== height) errors.push('Afbeelding heeft niet het gekozen formaat.');
  if (headlineContrast < 4.5) errors.push(`Contrast is te laag (${headlineContrast.toFixed(2)}).`);
  if (ctaContrast < 4.5) errors.push('CTA-contrast is te laag.');
  if (Math.abs(logo.aspect - logo.officialAspect) > 0.02) errors.push('Logo is vervormd.');
  if (sourceCheck.variance > 0.004 && photoCheck.variance < 0.0015) {
    errors.push('De originele foto is niet zichtbaar verwerkt.');
  }
  if (headlineBlock.lines > 3) errors.push('Headline past niet binnen drie regels.');
  if (headlineBlock.fontSize < spec.cta) errors.push('Headline is niet meer dominant ten opzichte van de CTA.');
  if (buttonTop + buttonH > height - spec.safeBottom + 1) errors.push('CTA valt buiten de veilige marge.');
  if (errors.length) {
    const error = new Error(errors.join(' '));
    error.gate = { ok: false, errors, headlineContrast, ctaContrast };
    throw error;
  }

  if (payload.out) await sharp(composed).png().toFile(payload.out);
  return {
    ok: true,
    engine: TEMPLATE_ENGINE_VERSION,
    variant,
    width,
    height,
    headline,
    cta,
    headlineContrast: Number(headlineContrast.toFixed(2)),
    ctaContrast: Number(ctaContrast.toFixed(2)),
    crop: photo.crop,
    scale: Number(photo.scale.toFixed(3)),
    logo: loadContentMachineLogo('horizontalPng'),
    logoWidth: logo.width,
    buttonTop,
    safeBottom: spec.safeBottom,
  };
}

export async function renderPreviewVariant(payload) {
  return renderTemplate(payload);
}
