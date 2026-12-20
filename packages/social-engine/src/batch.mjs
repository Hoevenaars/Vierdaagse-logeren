import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadContentMachineLogo } from '../../../src/lib/brand-assets.mjs';
import { approvePost, BRAND_ID, schedulePost, submitForReview } from './engine.mjs';
import { optimizeCopy } from './copy.mjs';
import { probeImage, renderImage } from './image.mjs';
import { matchPhoto } from './match.mjs';
import { audiencePlan, planSlots } from './planner.mjs';
import { getStorage, sha256 } from './storage.mjs';
import { templateFor } from './templates.mjs';
import { compactHeadline, shortCta } from './visual-engine.mjs';
import { variantForContent, visualCta, visualHeadline } from './visual-copy.mjs';
import { inventoryWebsiteContent, pickWebsiteBriefs, syncContentLibrary } from './content-library.mjs';

const IMAGE_TYPES = Object.freeze({
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
});

const BATCH_STATUSES = Object.freeze([
  'imported',
  'processing',
  'ready_for_review',
  'approved',
  'scheduled',
  'simulated',
  'needs_input',
  'partially_approved',
  'failed',
]);

function nowIso() {
  return new Date().toISOString();
}

function findBatch(state, id) {
  const batch = state.batches.find((row) => row.id === id);
  if (!batch) throw new Error('Batch niet gevonden.');
  return batch;
}

export function createBatch(state, input, actor = 'owner') {
  const batch = {
    id: randomUUID(),
    brandId: BRAND_ID,
    title: String(input.title || 'Nieuwe batch').slice(0, 160),
    audience: input.audience || 'mixed',
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    requestedCount: Math.min(20, Math.max(1, Number(input.requestedCount) || 20)),
    walkerShare: Number(input.walkerShare) || 3,
    providerShare: Number(input.providerShare) || 2,
    sourceMode: ['owner', 'website', 'combined'].includes(input.sourceMode) ? input.sourceMode : 'combined',
    language: ['nl', 'en', 'de'].includes(input.language) ? input.language : 'nl',
    platformMode: input.platformMode === 'mixed' ? 'mixed' : 'instagram',
    status: 'imported',
    mediaIds: [],
    textIds: [],
    postIds: [],
    missing: [],
    actor,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if (!batch.periodStart || !batch.periodEnd) throw new Error('Kies een publicatieperiode.');
  state.batches.unshift(batch);
  return batch;
}

export function importImage(state, batchId, file, actor = 'owner') {
  const batch = findBatch(state, batchId);
  const mime = file.mime;
  const ext = IMAGE_TYPES[mime];
  if (!ext) throw new Error('Alleen JPEG, PNG en WebP zijn toegestaan.');
  if (!file.buffer?.length) throw new Error('Leeg bestand.');
  if (file.buffer.length > 8 * 1024 * 1024) throw new Error('Bestand is groter dan 8 MB.');
  if (batch.mediaIds.length >= 25 && !state.media.some((row) => row.hash === sha256(file.buffer))) {
    throw new Error('Een batch mag maximaal 25 foto’s bevatten.');
  }
  const hash = sha256(file.buffer);
  const existing = state.media.find((row) => row.hash === hash);
  if (existing) {
    if (!batch.mediaIds.includes(existing.id)) batch.mediaIds.push(existing.id);
    return { media: existing, duplicate: true };
  }
  const storage = getStorage();
  const path = storage.writeOriginal(hash, ext, file.buffer);
  const info = probeImage(path);
  const media = {
    id: randomUUID(),
    batchId,
    filename: file.filename,
    mime,
    hash,
    width: info.width,
    height: info.height,
    orientation: info.orientation,
    uploadedAt: nowIso(),
    owner: actor,
    rightsConfirmed: file.rightsConfirmed === true,
    rightsStatus: file.rightsConfirmed === true ? 'cleared' : 'unconfirmed',
    focusX: Number.isFinite(Number(file.focusX)) ? Number(file.focusX) : 0.5,
    focusY: Number.isFinite(Number(file.focusY)) ? Number(file.focusY) : 0.48,
    categories: file.categories || [],
    tags: file.tags || [],
    audience: file.audience || 'general',
    originalPath: path,
    useCount: 0,
  };
  state.media.unshift(media);
  batch.mediaIds.push(media.id);
  batch.updatedAt = nowIso();
  return { media, duplicate: false };
}

export function parseTextImport(raw, format = 'paste') {
  const text = String(raw || '').trim();
  if (!text) return [];
  if (format === 'json') {
    const parsed = JSON.parse(text);
    const rows = Array.isArray(parsed) ? parsed : parsed.texts || [];
    return rows.map((row) => (typeof row === 'string' ? { body: row } : row));
  }
  if (format === 'csv') {
    return text.split(/\r?\n/).slice(1).map((line) => {
      const [body, audience, tags] = line.split(',').map((part) => part.trim());
      return { body, audience, tags: tags ? tags.split('|') : [] };
    }).filter((row) => row.body);
  }
  return text.split(/\n{2,}/).map((body) => ({ body: body.trim() })).filter((row) => row.body);
}

export function importTexts(state, batchId, rows, actor = 'owner') {
  const batch = findBatch(state, batchId);
  const created = [];
  for (const row of rows) {
    const body = String(row.body || '').trim();
    if (!body) continue;
    const text = {
      id: randomUUID(),
      batchId,
      body,
      audience: row.audience || batch.audience || 'walker',
      tags: row.tags || [],
      actor,
      createdAt: nowIso(),
    };
    state.texts.unshift(text);
    batch.textIds.push(text.id);
    created.push(text);
  }
  batch.updatedAt = nowIso();
  return created;
}

export function processBatch(state, batchId, actor = 'owner') {
  const batch = findBatch(state, batchId);
  batch.status = 'processing';
  batch.missing = [];
  const photos = batch.mediaIds.map((id) => state.media.find((row) => row.id === id)).filter(Boolean);
  const texts = batch.textIds.map((id) => state.texts.find((row) => row.id === id)).filter(Boolean);
  const mode = batch.sourceMode || 'combined';
  if (!photos.length) batch.missing.push('Geen foto’s aangeleverd.');
  if (mode !== 'website' && !texts.length) batch.missing.push('Geen teksten aangeleverd.');
  if (mode !== 'owner') {
    const synced = syncContentLibrary(state, inventoryWebsiteContent());
    if (!state.contentLibrary.some((item) => item.socialEligible && item.language === (batch.language || 'nl'))) {
      batch.missing.push('Geen bruikbare websitecontent gevonden.');
    }
    batch.sync = synced;
  }
  if (batch.missing.length) {
    batch.status = 'needs_input';
    batch.updatedAt = nowIso();
    return batch;
  }

  const target = Math.min(batch.requestedCount, 20, photos.length);
  const audiences = audiencePlan(target, batch.walkerShare, batch.providerShare);
  const used = new Set();
  const usedTexts = new Set();
  const usedCaptions = new Set(state.posts.map((post) => String(post.caption || '').toLowerCase()));
  const websiteBriefs = mode === 'owner' ? [] : pickWebsiteBriefs(state.contentLibrary, {
    language: batch.language || 'nl',
    used: state.sourceUsage || [],
    count: Math.min(60, target * 3),
    audiencePlan: audiences,
  });
  const logo = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));
  loadContentMachineLogo('horizontalPng');
  const created = [];

  const attemptLimit = Math.max(target * 3, websiteBriefs.length || target, photos.length);
  const usedBriefs = new Set();
  for (let index = 0; created.length < target && index < attemptLimit; index += 1) {
    const plannedAudience = audiences[created.length] === 'provider' ? 'provider' : 'walker';
    const websiteBrief = mode === 'owner' ? null : (
      websiteBriefs.find((brief) => !usedBriefs.has(`${brief.source.sourceId}:${brief.angle.id}`) && (mode === 'website' || brief.audience === plannedAudience))
      || null
    );
    const audience = mode === 'website' && websiteBrief
      ? websiteBrief.audience
      : plannedAudience;
    const ownerText = texts.find((row) => !usedTexts.has(row.id) && (row.audience === audience || row.audience === 'mixed'))
      || texts.find((row) => row.audience === audience || row.audience === 'mixed')
      || texts[index % Math.max(texts.length, 1)];
    if (ownerText) {
      usedTexts.add(ownerText.id);
      if (usedTexts.size === texts.length) usedTexts.clear();
    }
    let body = '';
    let sourceTextId = ownerText?.id || null;
    let sources = [];
    let extraWarnings = [];
    if (mode === 'website') {
      if (!websiteBrief) {
        batch.missing.push('Onvoldoende verschillende websiteonderwerpen.');
        break;
      }
      body = websiteBrief.body;
      sources = [sourceRef(websiteBrief)];
      extraWarnings = websiteBrief.warnings;
    } else if (mode === 'combined') {
      if (!websiteBrief && !ownerText) {
        batch.missing.push('Geen website- of eigenaarstekst beschikbaar.');
        break;
      }
      const websiteLine = websiteBrief
        ? `${websiteBrief.angle.lead} ${firstSentence(String(websiteBrief.body).replace(websiteBrief.angle.lead, '').trim())}`
        : '';
      body = [websiteLine, ownerText?.body].filter(Boolean).join(' ');
      sources = [
        ...(websiteBrief ? [sourceRef(websiteBrief)] : []),
        ...(ownerText ? [{ type: 'owner_text', sourceId: ownerText.id, text: ownerText.body }] : []),
      ];
      extraWarnings = websiteBrief?.warnings || [];
    } else {
      body = ownerText.body;
      sources = [{ type: 'owner_text', sourceId: ownerText.id, text: ownerText.body }];
    }
    const platform = batch.platformMode === 'mixed' && created.length % 2 === 1 ? 'facebook' : 'instagram';
    const language = batch.language || 'nl';
    const copy = optimizeCopy(body, audience, platform, mode === 'combined' ? ownerText?.body || '' : '', language);
    copy.warnings = [...new Set([...(copy.warnings || []), ...extraWarnings])];
    copy.sources = sources;
    if (copy.needsInput) {
      batch.missing.push('Brontekst heeft aanvulling nodig.');
      continue;
    }
    const captionKey = copy.caption.toLowerCase();
    if (mode !== 'owner' && usedCaptions.has(captionKey)) {
      if (websiteBrief) usedBriefs.add(`${websiteBrief.source.sourceId}:${websiteBrief.angle.id}`);
      batch.missing.push('Bijna identieke caption overgeslagen.');
      continue;
    }
    const matched = matchPhoto(photos, { body, audience, tags: ownerText?.tags || [] }, audience, used);
    const photo = matched?.photo;
    if (!photo) {
      batch.missing.push('Onvoldoende bruikbare foto’s met rechten.');
      break;
    }
    used.add(photo.id);
    photo.useCount += 1;
    usedCaptions.add(captionKey);
    if (websiteBrief) usedBriefs.add(`${websiteBrief.source.sourceId}:${websiteBrief.angle.id}`);
    const angle = websiteBrief?.angle.id || null;
    const topic = websiteBrief?.source.topic || '';
    const variant = variantForContent(audience, angle, topic);
    const template = templateFor(audience, platform, 'portrait', variant);
    const headline = visualHeadline({ audience, angle, topic, language, index: created.length });
    const visualCtaText = visualCta({ audience, angle, topic, language });
    const renderName = `${batch.id}-${index + 1}.png`;
    const renderPath = getStorage().writeRender(renderName, Buffer.from(''));
    const support = '';
    let visualGate;
    try {
      visualGate = renderImage({
        photo: photo.originalPath,
        logo,
        out: renderPath,
        width: template.width,
        height: template.height,
        headline,
        support,
        cta: visualCtaText,
        audience,
        template: template.kind || audience,
        variant,
        language,
        rightsConfirmed: photo.rightsConfirmed === true,
        focusX: photo.focusX ?? 0.5,
        focusY: photo.focusY ?? 0.48,
      });
    } catch (error) {
      visualGate = error.gate || { ok: false, errors: [error instanceof Error ? error.message : 'Rendering mislukt.'] };
    }
    const post = {
      id: randomUUID(),
      brandId: BRAND_ID,
      batchId: batch.id,
      caption: copy.caption,
      headline,
      support,
      cta: copy.cta,
      visualCta: visualCtaText,
      variant,
      language,
      visualGate,
      audience,
      platforms: [platform],
      media: [photo.id],
      sourcePhotoId: photo.id,
      sourceTextId,
      sourceText: copy.sourceText,
      sources: copy.sources,
      sourceMode: mode,
      websiteSourceId: websiteBrief?.source.sourceId || null,
      websiteUrl: websiteBrief?.source.url || null,
      websiteHash: websiteBrief?.source.contentHash || null,
      angle: websiteBrief?.angle.id || null,
      ownerText: ownerText?.body || null,
      photoFilename: photo.filename,
      warnings: copy.warnings,
      staleSource: false,
      rightsStatus: photo.rightsStatus,
      rightsConfirmed: photo.rightsConfirmed === true,
      template,
      renderPath,
      renderHash: sha256(getStorage().read(renderPath)),
      renderUrl: `/api/social-media?kind=render&id=${encodeURIComponent(renderName)}`,
      contentVersion: 1,
      approvedContentVersion: null,
      status: 'draft',
      scheduledAt: null,
      actor,
      history: [{ at: nowIso(), actor, action: 'batch_generated' }],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    state.posts.unshift(post);
    if (visualGate.ok) submitForReview(state, post.id, actor);
    else {
      post.status = 'failed';
      post.history.push({ at: nowIso(), actor, action: 'visual_gate_failed', errors: visualGate.errors || [] });
    }
    batch.postIds.push(post.id);
    created.push(post);
    if (websiteBrief) {
      state.sourceUsage.unshift({
        sourceId: websiteBrief.source.sourceId,
        topic: websiteBrief.source.topic,
        angle: websiteBrief.angle.id,
        contentHash: websiteBrief.source.contentHash,
        postId: post.id,
        at: nowIso(),
      });
    }
  }

  if (!created.length) batch.status = 'needs_input';
  else batch.status = 'ready_for_review';
  batch.updatedAt = nowIso();
  state.costLog.unshift({ at: nowIso(), batchId, aiCalls: 0, provider: null, euros: 0 });
  return { batch, posts: created };
}

function firstSentence(text) {
  const value = String(text || '').trim();
  const match = value.match(/^.*?[.!?](?:\s|$)/);
  return (match ? match[0] : value).trim();
}

function clipAtWord(text, max) {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  const sliced = value.slice(0, max);
  const cut = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf(' '));
  const clipped = (cut > 40 ? sliced.slice(0, cut) : sliced).replace(/[.,;:]+$/, '');
  return `${clipped}.`;
}

function sourceRef(brief) {
  return {
    type: 'website',
    sourceId: brief.source.sourceId,
    url: brief.source.url,
    file: brief.source.file,
    language: brief.source.language,
    title: brief.source.title,
    topic: brief.source.topic,
    contentHash: brief.source.contentHash,
    angle: brief.angle.id,
    text: brief.source.title,
  };
}

function photoRightsOk(state, post) {
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  return Boolean(photo?.rightsConfirmed && post.rightsConfirmed);
}

function postBlocked(state, post) {
  return (post.warnings && post.warnings.length) || post.staleSource || !photoRightsOk(state, post) || post.visualGate?.ok !== true;
}

function recordApproval(state, post, actor, batchId) {
  post.approvedContentVersion = post.contentVersion;
  post.approvedRenderHash = post.renderHash;
  state.approvalLog.unshift({
    user: actor,
    at: nowIso(),
    contentVersion: post.contentVersion,
    batchId,
    action: 'approved',
    postId: post.id,
  });
}

export function approveBatchPost(state, postId, actor = 'owner', acknowledgeWarnings = false) {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag goedkeuren.');
  const post = state.posts.find((row) => row.id === postId);
  if (!post) throw new Error('Post niet gevonden.');
  if (post.status !== 'pending_review') throw new Error('Alleen een post in review kan worden goedgekeurd.');
  if (post.staleSource) throw new Error('Bron is gewijzigd. Controleer de post opnieuw.');
  if (!photoRightsOk(state, post)) throw new Error('Fotorechten zijn niet bevestigd.');
  if (post.visualGate?.ok !== true) throw new Error(post.visualGate?.errors?.join(' ') || 'Visuele kwaliteitscontrole is niet geslaagd.');
  if (post.warnings?.length && !acknowledgeWarnings) {
    throw new Error('Deze post heeft waarschuwingen. Bevestig die eerst.');
  }
  approvePost(state, post.id, actor, 'Individuele goedkeuring');
  recordApproval(state, post, actor, post.batchId);
  return post;
}

export function approveBatchPosts(state, batchId, postIds, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag goedkeuren.');
  const batch = findBatch(state, batchId);
  const ids = postIds && postIds.length ? postIds : batch.postIds;
  const approved = [];
  for (const id of ids) {
    const post = state.posts.find((row) => row.id === id);
    if (!post || post.batchId !== batchId) continue;
    if (post.status !== 'pending_review' || postBlocked(state, post)) continue;
    approvePost(state, post.id, actor, 'Batchgoedkeuring');
    recordApproval(state, post, actor, batchId);
    approved.push(post.id);
  }
  const pending = batch.postIds.filter((id) => state.posts.find((post) => post.id === id)?.status === 'pending_review');
  batch.status = pending.length ? 'partially_approved' : 'approved';
  batch.updatedAt = nowIso();
  return { batch, approved, blocked: ids.filter((id) => !approved.includes(id)) };
}

export function scheduleBatch(state, batchId, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag inplannen.');
  const batch = findBatch(state, batchId);
  const approved = batch.postIds
    .map((id) => state.posts.find((post) => post.id === id))
    .filter((post) => post && post.status === 'approved' && post.visualGate?.ok === true);
  const existing = state.posts.map((post) => post.scheduledAt).filter(Boolean);
  const slots = planSlots(batch.periodStart, batch.periodEnd, approved.length, existing);
  approved.forEach((post, index) => {
    if (!slots[index]) return;
    schedulePost(state, post.id, slots[index], actor);
  });
  const unscheduled = approved.filter((post) => post.status !== 'scheduled');
  if (unscheduled.length) {
    batch.missing = [...(batch.missing || []), `Onvoldoende vrije tijdslots voor ${unscheduled.length} goedgekeurde posts.`];
    batch.status = 'partially_approved';
  } else {
    batch.status = 'scheduled';
  }
  batch.updatedAt = nowIso();
  return batch;
}

function invalidateApproval(post, actor, action) {
  post.contentVersion += 1;
  post.approvedContentVersion = null;
  post.approvedRenderHash = null;
  post.scheduledAt = null;
  if (post.visualGate && post.visualGate.ok !== true) post.status = 'failed';
  else if (post.status === 'failed' && post.visualGate?.ok) post.status = 'pending_review';
  else if (post.status !== 'rejected') post.status = 'pending_review';
  post.history.push({ at: nowIso(), actor, action, contentVersion: post.contentVersion });
  post.updatedAt = nowIso();
}

function rerenderPost(state, post) {
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  if (!photo) throw new Error('Foto ontbreekt.');
  const logo = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));
  loadContentMachineLogo('horizontalPng');
  try {
    post.visualGate = renderImage({
      photo: photo.originalPath,
      logo,
      out: post.renderPath,
      width: post.template.width,
      height: post.template.height,
      headline: post.headline,
      support: post.support || '',
      cta: post.visualCta || shortCta(post.audience, post.language),
      audience: post.audience,
      template: post.template.kind || post.audience,
      rightsConfirmed: photo.rightsConfirmed === true,
      variant: post.variant || post.template?.variant || 'cinematic',
      language: post.language || 'nl',
      focusX: post.focusX ?? photo.focusX ?? 0.5,
      focusY: post.focusY ?? photo.focusY ?? 0.48,
    });
  } catch (error) {
    post.visualGate = error.gate || { ok: false, errors: [error instanceof Error ? error.message : 'Rendering mislukt.'] };
    post.status = 'failed';
  }
  post.renderHash = sha256(getStorage().read(post.renderPath));
  post.photoFilename = photo.filename;
  post.rightsConfirmed = photo.rightsConfirmed === true;
  post.rightsStatus = photo.rightsStatus;
}

export function updateBatchPost(state, postId, patch, actor = 'owner') {
  const post = state.posts.find((row) => row.id === postId);
  if (!post) throw new Error('Post niet gevonden.');
  if (patch.caption) post.caption = String(patch.caption).slice(0, 2200);
  if (patch.headline) post.headline = compactHeadline(String(patch.headline).slice(0, 160));
  if (patch.cta) post.cta = String(patch.cta).slice(0, 160);
  if (patch.visualCta) post.visualCta = String(patch.visualCta).slice(0, 80);
  if (patch.support !== undefined) post.support = String(patch.support).slice(0, 120);
  if (patch.focusX !== undefined) post.focusX = Number(patch.focusX);
  if (patch.focusY !== undefined) post.focusY = Number(patch.focusY);
  if (patch.sourcePhotoId) post.sourcePhotoId = patch.sourcePhotoId;
  if (patch.variant === 'cinematic' || patch.variant === 'editorial') {
    post.variant = patch.variant;
    post.template = { ...post.template, variant: patch.variant };
  }
  if (patch.template) post.template = typeof patch.template === 'string'
    ? { ...post.template, variant: patch.template === 'editorial' ? 'editorial' : 'cinematic' }
    : patch.template;
  if (patch.headline || patch.cta || patch.visualCta || patch.support !== undefined || patch.focusX !== undefined || patch.focusY !== undefined || patch.sourcePhotoId || patch.template || patch.variant) rerenderPost(state, post);
  invalidateApproval(post, actor, 'edited');
  return post;
}

export function regenerateBatchPost(state, postId, actor = 'owner') {
  const post = state.posts.find((row) => row.id === postId);
  if (!post?.batchId) throw new Error('Batchpost niet gevonden.');
  const text = state.texts.find((row) => row.id === post.sourceTextId);
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  if (!photo) throw new Error('Bronmateriaal ontbreekt.');
  const body = post.sourceText || text?.body;
  if (!body) throw new Error('Bronmateriaal ontbreekt.');
  const copy = optimizeCopy(body, post.audience, post.platforms[0], '', post.language || 'nl');
  if (copy.needsInput) throw new Error(copy.warnings.join(' ') || 'Onvoldoende brontekst.');
  post.caption = copy.caption;
  post.headline = visualHeadline({
    audience: post.audience,
    angle: post.angle,
    topic: post.sources?.find((source) => source.topic)?.topic || '',
    language: post.language || 'nl',
  });
  post.support = '';
  post.cta = copy.cta;
  post.visualCta = visualCta({
    audience: post.audience,
    angle: post.angle,
    topic: post.sources?.find((source) => source.topic)?.topic || '',
    language: post.language || 'nl',
  });
  post.warnings = copy.warnings;
  rerenderPost(state, post);
  invalidateApproval(post, actor, 'regenerated');
  return post;
}

export function refreshFromSource(state, postId, actor = 'owner') {
  const post = state.posts.find((row) => row.id === postId);
  if (!post?.websiteSourceId) throw new Error('Deze post heeft geen websitebron.');
  syncContentLibrary(state, inventoryWebsiteContent());
  const source = state.contentLibrary.find((row) => row.sourceId === post.websiteSourceId);
  if (!source) throw new Error('Websitebron ontbreekt.');
  const body = post.ownerText ? `${source.text.slice(0, 180)} ${post.ownerText}` : source.text.slice(0, 280);
  const copy = optimizeCopy(body, post.audience, post.platforms[0], post.ownerText || '', post.language || 'nl');
  if (copy.needsInput) throw new Error(copy.warnings.join(' ') || 'Brontekst is onvoldoende.');
  post.caption = copy.caption;
  post.headline = visualHeadline({
    audience: post.audience,
    angle: post.angle,
    topic: post.sources?.find((source) => source.topic)?.topic || '',
    language: post.language || 'nl',
  });
  post.cta = copy.cta;
  post.visualCta = visualCta({
    audience: post.audience,
    angle: post.angle,
    topic: post.sources?.find((source) => source.topic)?.topic || '',
    language: post.language || 'nl',
  });
  post.sourceText = copy.sourceText;
  post.websiteHash = source.contentHash;
  post.warnings = copy.warnings;
  post.staleSource = false;
  post.sources = (post.sources || []).map((item) => (
    item.sourceId === source.sourceId ? { ...item, contentHash: source.contentHash, url: source.url, title: source.title } : item
  ));
  rerenderPost(state, post);
  invalidateApproval(post, actor, 'refreshed_from_source');
  return post;
}

export function rejectBatchPost(state, postId, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag afkeuren.');
  const post = state.posts.find((row) => row.id === postId);
  if (!post) throw new Error('Post niet gevonden.');
  post.status = 'rejected';
  post.history.push({ at: nowIso(), actor, action: 'rejected' });
  return post;
}

export { BATCH_STATUSES };
