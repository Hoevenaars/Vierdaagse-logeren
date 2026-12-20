/** Preview-only cinematic and editorial compositions.
 *  These variants are for owner review. They do not replace batch templates.
 */

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { loadContentMachineLogo } from '../../../src/lib/brand-assets.mjs';

const COLORS = Object.freeze({
  deep: '#04342c',
  teal: '#0f6e56',
  sand: '#f5efe1',
  orange: '#ef9f27',
});

const FONT_HEAD = fileURLToPath(new URL('../fonts/Fredoka-SemiBold.ttf', import.meta.url));
const FONT_BODY = fileURLToPath(new URL('../fonts/Inter-Regular.ttf', import.meta.url));
const FONT_BODY_STRONG = fileURLToPath(new URL('../fonts/Inter-SemiBold.ttf', import.meta.url));
const LOGO = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));

const WIDTH = 1080;
const HEIGHT = 1350;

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
  while (fontSize >= Math.max(22, size - 18)) {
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
    const lines = Math.max(1, Math.round(meta.height / (fontSize * 1.2)));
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

async function sampleContrast(buffer, region, textHex) {
  const { data, info } = await sharp(buffer)
    .extract({
      left: clamp(Math.round(region.left), 0, WIDTH - 1),
      top: clamp(Math.round(region.top), 0, HEIGHT - 1),
      width: Math.max(1, Math.min(Math.round(region.width), WIDTH - Math.round(region.left))),
      height: Math.max(1, Math.min(Math.round(region.height), HEIGHT - Math.round(region.top))),
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) sum += luminance(data[i], data[i + 1], data[i + 2]);
  return contrastRatio(sum / pixels, hexLuminance(textHex));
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
  return { buffer, crop, scale };
}

async function officialLogo(width) {
  loadContentMachineLogo('horizontalPng');
  const meta = await sharp(LOGO).metadata();
  const height = Math.round(meta.height * (width / meta.width));
  const buffer = await sharp(LOGO).resize(width, height, { fit: 'fill' }).png().toBuffer();
  return { buffer, width, height };
}

function logoPlate(logoW, logoH) {
  const pad = 16;
  return {
    pad,
    buffer: Buffer.from(`<svg width="${logoW + pad * 2}" height="${logoH + pad * 2}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" rx="18" fill="${COLORS.sand}" fill-opacity="0.95"/>
    </svg>`),
  };
}

function cinematicOverlay() {
  return Buffer.from(`<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="top" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="0.28"/>
        <stop offset="0.18" stop-color="${COLORS.deep}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="bottom" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="${COLORS.deep}" stop-opacity="0.92"/>
        <stop offset="0.24" stop-color="${COLORS.deep}" stop-opacity="0.7"/>
        <stop offset="0.46" stop-color="${COLORS.deep}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#top)"/>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bottom)"/>
  </svg>`);
}

function editorialOverlay(panelY) {
  return Buffer.from(`<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${panelY}" width="${WIDTH}" height="${HEIGHT - panelY}" fill="${COLORS.sand}"/>
    <rect x="0" y="${panelY}" width="${WIDTH}" height="8" fill="${COLORS.orange}"/>
  </svg>`);
}

export async function renderPreviewVariant(payload) {
  const variant = payload.variant === 'editorial' ? 'editorial' : 'cinematic';
  const audience = payload.audience === 'provider' ? 'provider' : 'walker';
  const headline = String(payload.headline || '').trim();
  const support = String(payload.support || '').trim();
  const cta = String(payload.cta || '').trim();
  if (!headline || !cta) throw new Error('Headline en CTA zijn verplicht.');

  const marginX = 72;
  const textW = WIDTH - marginX * 2;
  const logo = await officialLogo(248);
  const plate = logoPlate(logo.width, logo.height);
  const logoLeft = marginX;
  const logoTop = 56;

  const cinematic = variant === 'cinematic';
  const textColor = cinematic ? COLORS.sand : COLORS.deep;
  const supportColor = cinematic ? COLORS.sand : COLORS.teal;
  const ctaColor = cinematic ? COLORS.orange : COLORS.teal;
  const headlineBlock = await renderTextBlock({
    text: headline,
    fontfile: FONT_HEAD,
    size: cinematic ? 64 : 60,
    color: textColor,
    width: textW,
    maxLines: 3,
  });
  const supportBlock = support
    ? await renderTextBlock({
      text: support,
      fontfile: FONT_BODY,
      size: 28,
      color: supportColor,
      width: textW,
      maxLines: 2,
    })
    : null;
  const ctaBlock = await renderTextBlock({
    text: cta,
    fontfile: FONT_BODY_STRONG,
    size: 28,
    color: ctaColor,
    width: textW,
    maxLines: 1,
  });

  const textStack = headlineBlock.height + (supportBlock ? supportBlock.height + 18 : 0) + 28 + ctaBlock.height;
  const panelY = cinematic ? HEIGHT : Math.max(860, HEIGHT - 72 - textStack - 56);
  const photoBox = cinematic
    ? { width: WIDTH, height: HEIGHT }
    : { width: WIDTH, height: panelY };
  const photo = await preparePhoto(payload.photo, photoBox, payload.focusX ?? 0.5, payload.focusY ?? 0.48);

  const accentY = cinematic ? HEIGHT - 168 - textStack - 28 : panelY + 36;
  const headlineTop = cinematic ? accentY + 26 : panelY + 40;
  const supportTop = headlineTop + headlineBlock.height + 18;
  const ctaTop = (supportBlock ? supportTop + supportBlock.height : headlineTop + headlineBlock.height) + 26;
  if (ctaTop + ctaBlock.height > HEIGHT - 64) throw new Error('Tekst valt buiten de veilige marge.');

  const composites = [
    { input: photo.buffer, left: 0, top: 0 },
    { input: cinematic ? cinematicOverlay() : editorialOverlay(panelY), left: 0, top: 0 },
    { input: plate.buffer, left: logoLeft - plate.pad, top: logoTop - plate.pad },
    { input: logo.buffer, left: logoLeft, top: logoTop },
  ];
  if (cinematic) {
    composites.push({
      input: Buffer.from(`<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
        <rect x="${marginX}" y="${accentY}" width="72" height="6" rx="3" fill="${COLORS.orange}"/>
      </svg>`),
      left: 0,
      top: 0,
    });
  }
  composites.push({ input: headlineBlock.buffer, left: marginX, top: headlineTop });
  if (supportBlock) composites.push({ input: supportBlock.buffer, left: marginX, top: supportTop });
  composites.push({ input: ctaBlock.buffer, left: marginX, top: ctaTop });

  const composed = await sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 3, background: cinematic ? COLORS.deep : COLORS.sand },
  }).composite(composites).png().toBuffer();

  const background = await sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 3, background: cinematic ? COLORS.deep : COLORS.sand },
  }).composite(composites.filter((item) => (
    item.input !== headlineBlock.buffer
    && item.input !== supportBlock?.buffer
    && item.input !== ctaBlock.buffer
  ))).png().toBuffer();

  const headlineContrast = await sampleContrast(background, {
    left: marginX,
    top: headlineTop,
    width: Math.min(headlineBlock.width, textW),
    height: headlineBlock.height,
  }, textColor);

  const meta = await sharp(composed).metadata();
  const errors = [];
  if (meta.width !== WIDTH || meta.height !== HEIGHT) errors.push('Afbeelding heeft niet het gekozen formaat.');
  if (headlineContrast < 4.5) errors.push(`Contrast is te laag (${headlineContrast.toFixed(2)}).`);
  if (errors.length) {
    const error = new Error(errors.join(' '));
    error.gate = { ok: false, errors, headlineContrast };
    throw error;
  }

  await sharp(composed).png().toFile(payload.out);
  return {
    ok: true,
    variant,
    audience,
    width: WIDTH,
    height: HEIGHT,
    headline,
    support,
    cta,
    headlineContrast: Number(headlineContrast.toFixed(2)),
    crop: photo.crop,
    scale: Number(photo.scale.toFixed(3)),
    logo: loadContentMachineLogo('horizontalPng'),
  };
}
