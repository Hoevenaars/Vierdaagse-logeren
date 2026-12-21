/** Graphic information template V2.6.
 *  No photo required. Official logo, Fredoka and Inter, flat brand colours.
 */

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
const DEFAULT_LOGO = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));

function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function renderTextBlock({ text, fontfile, size, color, width, maxLines }) {
  let fontSize = size;
  while (fontSize >= Math.max(22, size - 14)) {
    const markup = `<span foreground="${color}" font="VL ${fontSize}">${escapeXml(text)}</span>`;
    const buffer = await sharp({
      text: { text: markup, fontfile, rgba: true, dpi: 72, width, align: 'left', wrap: 'word' },
    }).png().toBuffer();
    const meta = await sharp(buffer).metadata();
    const lines = Math.max(1, Math.round(meta.height / (fontSize * 1.22)));
    if (meta.width <= width + 2 && lines <= maxLines) {
      return { buffer, width: meta.width, height: meta.height };
    }
    fontSize -= 2;
  }
  throw new Error(`Tekst past niet: ${text}`);
}

export async function renderGraphic(payload) {
  const width = Number(payload.width || 1080);
  const height = Number(payload.height || 1350);
  const headline = String(payload.headline || '').trim();
  const cta = String(payload.cta || '').trim();
  const items = (payload.items || []).map((item) => String(item).trim()).filter(Boolean);
  const errors = [];
  if (!headline) errors.push('Headline ontbreekt.');
  if (!cta) errors.push('CTA ontbreekt.');
  const body = String(payload.body || '').trim();
  if (!body && items.length < 2) errors.push('Een informatiepost heeft minstens twee inhoudelijke punten.');
  if (payload.logo) loadContentMachineLogo('horizontalPng');
  if (errors.length) return { ok: false, errors, engine: 'v2.6.0' };

  const marginX = 72;
  const textW = width - marginX * 2;
  const logoPath = payload.logo || DEFAULT_LOGO;
  const logo = await sharp(logoPath).resize({ width: 228 }).png().toBuffer();
  const logoMeta = await sharp(logo).metadata();
  const kicker = await renderTextBlock({
    text: payload.kicker || 'Praktische tip',
    fontfile: FONT_BODY_STRONG,
    size: 28,
    color: COLORS.teal,
    width: textW,
    maxLines: 1,
  });
  const headlineBlock = await renderTextBlock({
    text: headline,
    fontfile: FONT_HEAD,
    size: 64,
    color: COLORS.deep,
    width: textW,
    maxLines: 3,
  });
  const bodyBlock = body
    ? await renderTextBlock({
      text: body,
      fontfile: FONT_BODY,
      size: 36,
      color: COLORS.deep,
      width: textW,
      maxLines: 5,
    })
    : null;
  const itemBlocks = [];
  for (const item of items.slice(0, 5)) {
    itemBlocks.push(await renderTextBlock({
      text: item,
      fontfile: FONT_BODY,
      size: 32,
      color: COLORS.deep,
      width: textW - 78,
      maxLines: 3,
    }));
  }
  const source = payload.sourceLabel
    ? await renderTextBlock({
      text: payload.sourceLabel,
      fontfile: FONT_BODY,
      size: 24,
      color: COLORS.teal,
      width: textW,
      maxLines: 2,
    })
    : null;
  const ctaText = await renderTextBlock({
    text: cta,
    fontfile: FONT_BODY_STRONG,
    size: 32,
    color: COLORS.deep,
    width: 560,
    maxLines: 1,
  });

  const buttonW = Math.max(280, ctaText.width + 72);
  const buttonH = 78;
  const buttonTop = height - 72 - buttonH;
  let cursor = 56 + logoMeta.height + 36;
  const layers = [
    { input: Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="${width}" height="${height}" fill="${COLORS.sand}"/><rect width="18" height="${height}" fill="${COLORS.orange}"/></svg>`), left: 0, top: 0 },
    { input: logo, left: marginX, top: 56 },
  ];
  cursor = 56 + logoMeta.height + 40;
  layers.push({ input: kicker.buffer, left: marginX, top: cursor });
  cursor += kicker.height + 18;
  layers.push({ input: headlineBlock.buffer, left: marginX, top: cursor });
  cursor += headlineBlock.height + 36;
  if (bodyBlock) {
    layers.push({ input: bodyBlock.buffer, left: marginX, top: cursor });
    cursor += bodyBlock.height + 28;
  }
  for (const [index, block] of itemBlocks.entries()) {
    const number = await renderTextBlock({
      text: String(index + 1),
      fontfile: FONT_BODY_STRONG,
      size: 26,
      color: COLORS.deep,
      width: 40,
      maxLines: 1,
    });
    const badge = await sharp(Buffer.from(`<svg width="52" height="52" xmlns="http://www.w3.org/2000/svg"><circle cx="26" cy="26" r="26" fill="${COLORS.orange}"/></svg>`))
      .composite([{ input: number.buffer, left: Math.round((52 - number.width) / 2), top: Math.round((52 - number.height) / 2) }])
      .png()
      .toBuffer();
    layers.push({ input: badge, left: marginX, top: cursor });
    layers.push({ input: block.buffer, left: marginX + 72, top: cursor + 4 });
    cursor += Math.max(52, block.height) + 22;
  }
  if (source) {
    layers.push({ input: source.buffer, left: marginX, top: Math.min(cursor + 8, buttonTop - source.height - 24) });
  }
  if (cursor > buttonTop - 24) errors.push('Tekst valt buiten de veilige marge.');
  layers.push({
    input: Buffer.from(`<svg width="${buttonW}" height="${buttonH}" xmlns="http://www.w3.org/2000/svg"><rect width="${buttonW}" height="${buttonH}" rx="${buttonH / 2}" fill="${COLORS.orange}"/></svg>`),
    left: marginX,
    top: buttonTop,
  });
  layers.push({
    input: ctaText.buffer,
    left: marginX + Math.round((buttonW - ctaText.width) / 2),
    top: buttonTop + Math.round((buttonH - ctaText.height) / 2),
  });

  await sharp({
    create: { width, height, channels: 3, background: COLORS.sand },
  }).composite(layers).png().toFile(payload.out);

  return {
    ok: errors.length === 0,
    errors,
    engine: 'v2.6.0',
    width,
    height,
    format: payload.format || 'graphic',
  };
}
