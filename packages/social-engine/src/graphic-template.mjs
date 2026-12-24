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

/** Editorial carousel: strong covers, clear reading rhythm, and one CTA on the last card.
 * The original official logo is always rendered on its light brand surface.
 */
async function renderEditorialCarousel(payload) {
  const width = Number(payload.width || 1080), height = Number(payload.height || 1350);
  const index = Number(payload.slideIndex || 0), count = Number(payload.slideCount || 3);
  const headline = String(payload.headline || '').trim(), body = String(payload.body || '').trim();
  const cta = String(payload.cta || '').trim();
  const errors = [];
  if (!headline || !body || !cta || !Number.isInteger(index) || !Number.isInteger(count) || count<3 || count>5 || index<0 || index>=count) {
    return {ok:false,errors:['Carrouseltekst, CTA of slidevolgorde ontbreekt.'],engine:'v3.0.0'};
  }
  if (payload.logo) loadContentMachineLogo('horizontalPng');
  const sc = width / 1080;
  const px = v => Math.round(v*sc);
  const margin = px(72);
  const cardX = margin, cardY = px(185), cardW = width-2*margin, cardH = height-cardY-px(150);
  const cover = index===0, last=index===count-1, dark=cover||last;
  const photoCover = cover && Boolean(payload.photo);
  const fg=dark?COLORS.sand:COLORS.deep;
  const accent=dark?COLORS.orange:COLORS.teal;
  const panel=dark?COLORS.deep:'#fffaf0';
  const inner=px(64), tx=cardX+inner, textW=cardW-2*inner;
  const logo=await sharp(payload.logo||DEFAULT_LOGO).resize({width:px(250)}).png().toBuffer();
  const headerStep=await renderTextBlock({text:`${String(index+1).padStart(2,'0')} / ${String(count).padStart(2,'0')}`,fontfile:FONT_BODY_STRONG,size:px(27),color:COLORS.teal,width:px(150),maxLines:1});
  const label=await renderTextBlock({text:cover?'VIERDAAGSE IN ZICHT':last?'JOUW VOLGENDE STAP':'GOED OM TE WETEN',fontfile:FONT_BODY_STRONG,size:px(25),color:accent,width:textW,maxLines:1});
  const head=await renderTextBlock({text:headline,fontfile:FONT_HEAD,size:px(photoCover?75:cover?90:78),color:fg,width:textW,maxLines:3});
  const copy=await renderTextBlock({text:body,fontfile:FONT_BODY,size:px(photoCover?38:42),color:fg,width:textW,maxLines:4});
  const footer=await renderTextBlock({text:last?cta:'Swipe verder  →',fontfile:FONT_BODY_STRONG,size:px(32),color:last?COLORS.deep:COLORS.teal,width:px(690),maxLines:1});
  const progressW=px(136), gap=px(12), progressX=margin, progressY=height-px(54);
  const arcs = dark
    ? `<path d="M ${cardX+cardW-px(300)},${cardY+cardH} Q ${cardX+cardW-px(125)},${cardY+cardH-px(310)} ${cardX+cardW},${cardY+cardH-px(180)}" fill="none" stroke="${COLORS.orange}" stroke-opacity=".24" stroke-width="${px(54)}"/><circle cx="${cardX+cardW-px(73)}" cy="${cardY+px(73)}" r="${px(18)}" fill="${COLORS.orange}"/>`
    : `<circle cx="${cardX+cardW-px(83)}" cy="${cardY+cardH-px(90)}" r="${px(155)}" fill="${COLORS.orange}" fill-opacity=".09"/><circle cx="${cardX+cardW-px(110)}" cy="${cardY+cardH-px(102)}" r="${px(47)}" fill="none" stroke="${COLORS.teal}" stroke-opacity=".14" stroke-width="${px(14)}"/>`;
  const bars=Array.from({length:count},(_,i)=>`<rect x="${progressX+i*(progressW+gap)}" y="${progressY}" width="${progressW}" height="${px(8)}" rx="${px(4)}" fill="${i===index?COLORS.orange:'#d2d7c8'}"/>`).join('');
  const bg=Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="card"><rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${px(48)}"/></clipPath></defs><rect width="${width}" height="${height}" fill="${COLORS.sand}"/><rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="${px(48)}" fill="${panel}"/><g clip-path="url(#card)">${arcs}</g>${bars}</svg>`);
  const photoH=photoCover?px(435):0;
  const labelY=photoCover?cardY+photoH+px(38):cardY+px(76);
  const textH=head.height+copy.height+px(photoCover?24:42);
  const headY=photoCover?labelY+label.height+px(24):Math.max(labelY+label.height+px(54),cardY+Math.round((cardH-textH)/2));
  const bodyY=headY+head.height+px(photoCover?24:42);
  const contentBottom=bodyY+copy.height;
  const footerY=height-px(117);
  if(contentBottom>cardY+cardH-px(photoCover?30:70)) errors.push('Tekst valt buiten de veilige marge.');
  const layers=[{input:bg,left:0,top:0},{input:logo,left:margin,top:px(53)},{input:headerStep.buffer,left:width-margin-headerStep.width,top:px(72)}];
  if(photoCover){
    const mask=Buffer.from(`<svg width="${cardW}" height="${photoH}" xmlns="http://www.w3.org/2000/svg"><path d="M 0,${photoH} V ${px(48)} Q 0,0 ${px(48)},0 H ${cardW-px(48)} Q ${cardW},0 ${cardW},${px(48)} V ${photoH} Z" fill="white"/></svg>`);
    const photo=await sharp(payload.photo).resize({width:cardW,height:photoH,fit:'cover',position:'centre'}).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
    layers.push({input:photo,left:cardX,top:cardY});
  }
  layers.push({input:label.buffer,left:tx,top:labelY},{input:head.buffer,left:tx,top:headY},{input:copy.buffer,left:tx,top:bodyY});
  if(last){
    const buttonW=Math.min(cardW,footer.width+px(74)),buttonH=px(64);
    layers.push({input:Buffer.from(`<svg width="${buttonW}" height="${buttonH}" xmlns="http://www.w3.org/2000/svg"><rect width="${buttonW}" height="${buttonH}" rx="${buttonH/2}" fill="${COLORS.orange}"/></svg>`),left:margin,top:footerY-px(11)});
    layers.push({input:footer.buffer,left:margin+px(37),top:footerY-px(11)+Math.round((buttonH-footer.height)/2)});
  }else{
    layers.push({input:footer.buffer,left:margin,top:footerY});
  }
  await sharp({create:{width,height,channels:3,background:COLORS.sand}}).composite(layers).png().toFile(payload.out);
  return {ok:errors.length===0,errors,engine:'v3.0.0',width,height,format:'carousel'};
}

export async function renderGraphic(payload) {
  if (payload.format === 'carousel' && payload.slideCount) return renderEditorialCarousel(payload);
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

