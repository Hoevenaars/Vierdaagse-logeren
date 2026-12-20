import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContentMachineLogo } from '../../../src/lib/brand-assets.mjs';
import { approvePost, BRAND_ID, schedulePost, submitForReview } from './engine.mjs';
import { optimizeCopy } from './copy.mjs';
import { matchPhoto } from './match.mjs';
import { audiencePlan, planSlots } from './planner.mjs';
import { getStorage, sha256 } from './storage.mjs';
import { templateFor } from './templates.mjs';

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

function probeImage(path) {
  const result = spawnSync('python3', [fileURLToPath(new URL('../../../scripts/social_image.py', import.meta.url)), 'probe', path], {
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(result.stderr || 'Afbeelding kon niet worden gelezen.');
  return JSON.parse(result.stdout);
}

function renderImage(payload) {
  const result = spawnSync('python3', [fileURLToPath(new URL('../../../scripts/social_image.py', import.meta.url)), 'render'], {
    encoding: 'utf8',
    input: JSON.stringify(payload),
  });
  if (result.status !== 0) throw new Error(result.stderr || 'Render mislukt.');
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
    rightsStatus: file.rightsStatus || 'owner_supplied',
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
  if (!photos.length) batch.missing.push('Geen foto’s aangeleverd.');
  if (!texts.length) batch.missing.push('Geen teksten aangeleverd.');
  if (batch.missing.length) {
    batch.status = 'needs_input';
    batch.updatedAt = nowIso();
    return batch;
  }

  const target = Math.min(batch.requestedCount, 20, photos.length);
  const audiences = audiencePlan(target, batch.walkerShare, batch.providerShare);
  const used = new Set();
  const usedTexts = new Set();
  const logo = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));
  loadContentMachineLogo('horizontalPng');
  const created = [];

  for (let index = 0; index < target; index += 1) {
    const audience = audiences[index] === 'provider' ? 'provider' : 'walker';
    const text = texts.find((row) => !usedTexts.has(row.id) && (row.audience === audience || row.audience === 'mixed'))
      || texts.find((row) => row.audience === audience || row.audience === 'mixed')
      || texts[index % texts.length];
    usedTexts.add(text.id);
    if (usedTexts.size === texts.length) usedTexts.clear();
    const matched = matchPhoto(photos, text, audience, used);
    const photo = matched?.photo;
    if (!photo) {
      batch.missing.push('Onvoldoende bruikbare foto’s met rechten.');
      break;
    }
    used.add(photo.id);
    photo.useCount += 1;
    const platform = index % 2 === 0 ? 'instagram' : 'facebook';
    const copy = optimizeCopy(text.body, audience, platform);
    if (copy.needsInput) {
      batch.missing.push(`Tekst ${text.id} heeft aanvulling nodig.`);
      continue;
    }
    const template = templateFor(audience, platform);
    const renderName = `${batch.id}-${index + 1}.png`;
    const renderPath = getStorage().writeRender(renderName, Buffer.from(''));
    renderImage({
      photo: photo.originalPath,
      logo,
      out: renderPath,
      width: template.width,
      height: template.height,
      headline: copy.headline,
      cta: copy.cta,
    });
    const post = {
      id: randomUUID(),
      brandId: BRAND_ID,
      batchId: batch.id,
      caption: copy.caption,
      headline: copy.headline,
      cta: copy.cta,
      audience,
      platforms: [platform],
      media: [photo.id],
      sourcePhotoId: photo.id,
      sourceTextId: text.id,
      sourceText: copy.sourceText,
      sources: copy.sources,
      warnings: copy.warnings,
      rightsStatus: photo.rightsStatus,
      template,
      renderPath,
      renderUrl: `/api/social-media?kind=render&id=${encodeURIComponent(renderName)}`,
      contentVersion: 1,
      status: 'draft',
      scheduledAt: null,
      actor,
      history: [{ at: nowIso(), actor, action: 'batch_generated' }],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    submitForReview(state, (state.posts.unshift(post), post.id), actor);
    batch.postIds.push(post.id);
    created.push(post);
  }

  if (!created.length) batch.status = 'needs_input';
  else batch.status = 'ready_for_review';
  batch.updatedAt = nowIso();
  state.costLog.unshift({ at: nowIso(), batchId, aiCalls: 0, provider: null, euros: 0 });
  return { batch, posts: created };
}

function postBlocked(post) {
  return (post.warnings && post.warnings.length) || !['owner_supplied', 'cleared'].includes(post.rightsStatus);
}

export function approveBatchPosts(state, batchId, postIds, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag goedkeuren.');
  const batch = findBatch(state, batchId);
  const ids = postIds && postIds.length ? postIds : batch.postIds;
  const approved = [];
  for (const id of ids) {
    const post = state.posts.find((row) => row.id === id);
    if (!post || post.batchId !== batchId) continue;
    if (postBlocked(post)) continue;
    if (post.status === 'pending_review') approvePost(state, post.id, actor, 'Batchgoedkeuring');
    state.approvalLog.unshift({
      user: actor,
      at: nowIso(),
      contentVersion: post.contentVersion,
      batchId,
      action: 'approved',
      postId: post.id,
    });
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
    .filter((post) => post && post.status === 'approved');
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

export function updateBatchPost(state, postId, patch, actor = 'owner') {
  const post = state.posts.find((row) => row.id === postId);
  if (!post) throw new Error('Post niet gevonden.');
  if (patch.caption) post.caption = String(patch.caption).slice(0, 2200);
  if (patch.headline) post.headline = String(patch.headline).slice(0, 160);
  post.contentVersion += 1;
  if (['approved', 'scheduled'].includes(post.status)) post.status = 'pending_review';
  post.history.push({ at: nowIso(), actor, action: 'edited', contentVersion: post.contentVersion });
  post.updatedAt = nowIso();
  return post;
}

export function regenerateBatchPost(state, postId, actor = 'owner') {
  const post = state.posts.find((row) => row.id === postId);
  if (!post?.batchId) throw new Error('Batchpost niet gevonden.');
  const text = state.texts.find((row) => row.id === post.sourceTextId);
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  if (!text || !photo) throw new Error('Bronmateriaal ontbreekt.');
  const copy = optimizeCopy(text.body, post.audience, post.platforms[0]);
  if (copy.needsInput) throw new Error(copy.warnings.join(' ') || 'Onvoldoende brontekst.');
  const logo = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));
  loadContentMachineLogo('horizontalPng');
  renderImage({
    photo: photo.originalPath,
    logo,
    out: post.renderPath,
    width: post.template.width,
    height: post.template.height,
    headline: copy.headline,
    cta: copy.cta,
  });
  post.caption = copy.caption;
  post.headline = copy.headline;
  post.cta = copy.cta;
  post.warnings = copy.warnings;
  post.contentVersion += 1;
  post.status = 'pending_review';
  post.history.push({ at: nowIso(), actor, action: 'regenerated', contentVersion: post.contentVersion });
  post.updatedAt = nowIso();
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
