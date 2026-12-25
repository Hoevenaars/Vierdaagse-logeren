import { allocateMix } from './machine-settings.mjs';
import { recordPublicationSnapshot } from './publish-approval.mjs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadContentMachineLogo } from '../../../src/lib/brand-assets.mjs';
import { approvePost, BRAND_ID, schedulePost, submitForReview } from './engine.mjs';
import { optimizeCopy } from './copy.mjs';
import { probeImage, renderImage } from './image.mjs';
import { matchRelevantPhoto } from './match.mjs';
import { topicsFor, TOPICS } from './content-pillars.mjs';
import { stockRenderNames } from './automatic-stock.mjs';
import { socialCaption } from './social-editorial.mjs';
import { assessContentQuality, nearlySame, similarity } from './content-quality.mjs';
import { assessWebsiteText } from './content-library.mjs';
import { audiencePlan, planSlots } from './planner.mjs';
import { getStorage, sha256 } from './storage.mjs';
import { templateFor } from './templates.mjs';
import { compactHeadline, shortCta } from './visual-engine.mjs';
import { variantForContent, visualCta, visualHeadline } from './visual-copy.mjs';
import { inventoryWebsiteContent, pickWebsiteBriefs, syncContentLibrary } from './content-library.mjs';
import { assessPhotoRights, ownerSuppliedRightsAudit, unverifiedRightsAudit } from './rights.mjs';
import { loadImageBank } from './image-bank.mjs';
import { inferPhotoTags } from './photo-tags.mjs';
import { aiBankCandidate, combinePrivateBankPhotos, privateBankObjectName } from './private-bank.mjs';
import { renderGraphicImage } from './image.mjs';
import { CAROUSELS, GRAPHICS, formatForTopic } from './content-formats.mjs';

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
    walkerShare: Number.isInteger(Number(input.walkerShare)) && Number(input.walkerShare)>=0 ? Math.min(20,Number(input.walkerShare)) : 3,
    providerShare: Number.isInteger(Number(input.providerShare)) && Number(input.providerShare)>=0 ? Math.min(20,Number(input.providerShare)) : 2,
    sourceMode: ['owner', 'website', 'combined'].includes(input.sourceMode) ? input.sourceMode : 'combined',
    language: ['nl', 'en', 'de'].includes(input.language) ? input.language : 'nl',
    formatMix: input.formatMix && ['photo','carousel','graphic'].every(k=>Number.isInteger(input.formatMix[k]) && input.formatMix[k]>=0 && input.formatMix[k]<=100) && ['photo','carousel','graphic'].reduce((n,k)=>n+input.formatMix[k],0)===100 ? {photo:input.formatMix.photo,carousel:input.formatMix.carousel,graphic:input.formatMix.graphic} : null,
    platformMode: input.platformMode === 'mixed' ? 'mixed' : 'instagram',
    status: 'imported',
    mediaIds: [],
    textIds: [],
    postIds: [],
    missing: [],
    actor,
    ...(actor === 'automatic-stock' ? {automaticRefill:true,rotationDays:21} : {}),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  if(batch.walkerShare+batch.providerShare===0)throw Error('Kies minstens één doelgroep.');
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
    rightsStatus: file.rightsConfirmed === true ? 'verified' : 'unconfirmed',
    rightsAudit: file.rightsConfirmed === true
      ? ownerSuppliedRightsAudit(hash)
      : unverifiedRightsAudit('Geen aantoonbaar bewijs van publicatierechten.'),
    focusX: Number.isFinite(Number(file.focusX)) ? Number(file.focusX) : 0.5,
    focusY: Number.isFinite(Number(file.focusY)) ? Number(file.focusY) : 0.48,
    categories: file.categories || [],
    tags: inferPhotoTags(file.filename, file.tags || []),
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

export function attachImageBank(state, batch) {
  let images = [];
  try {
    images = loadImageBank().filter((image) => image.usable && !image.duplicateOf);
  } catch {
    images = [];
  }
  for (const image of images) {
    const existing = state.media.find((row) => row.hash === image.hash || row.id === `bank:${image.id}`);
    if (existing) {
      if (!batch.mediaIds.includes(existing.id)) batch.mediaIds.push(existing.id);
      if(existing.bankId===image.id&&existing.hash===image.hash)existing.originalPath=image.path;
      continue;
    }
    const media = {
      id: `bank:${image.id}`,
      batchId: batch.id,
      filename: image.file,
      mime: 'image/webp',
      hash: image.hash,
      width: image.width,
      height: image.height,
      orientation: image.orientation,
      uploadedAt: nowIso(),
      owner: 'image-bank',
      rightsConfirmed: true,
      rightsStatus: 'verified',
      rightsAudit: image.rightsAudit,
      focusX: 0.5,
      focusY: 0.48,
      categories: [image.category].filter(Boolean),
      tags: inferPhotoTags(image.file, [
        ...(image.tags || []),
        ...(image.depictsNijmegenView ? ['nijmegen', 'stad'] : []),
      ]),
      audience: image.audience || 'general',
      originalPath: image.path,
      bankId: image.id,
      useCount: 0,
    };
    state.media.unshift(media);
    batch.mediaIds.push(media.id);
  }
  return batch.mediaIds.length;
}

export function recentComparablePosts(state, batchId, created = [], now = new Date()) {
  const live = new Set(['pending_review', 'approved', 'scheduled', 'published_simulated', 'published']);
  const batch=state.batches?.find(b=>b.id===batchId);
  // Keep the existing permanent duplicate rules for manually generated batches.
  if(!batch?.automaticRefill)return [...state.posts,...created].filter(item=>!['needs_media','failed','rejected'].includes(item.status)&&(item.batchId===batchId||live.has(item.status)));
  const cutoff=now.getTime()-21*86400000;
  const sources=new Map((state.contentLibrary||[]).map(s=>[s.sourceId,s.contentHash]));
  const publicationTimes=new Map((state.publishLog||[]).map(l=>[l.postId,l.at]));
  return [...state.posts,...created].filter(item=>{
    if(['needs_media','failed','rejected'].includes(item.status))return false;
    if(item.batchId===batchId)return true;
    if(['published','published_simulated'].includes(item.status)){
      const at=Date.parse(publicationTimes.get(item.id)||item.updatedAt||item.createdAt);
      return !Number.isFinite(at)||at>=cutoff;
    }
    return Boolean(stockRenderNames(state,item,sources));
  });
}

function clearRegenerablePosts(state, batch) {
  const keep = new Set(['approved', 'scheduled', 'published_simulated', 'published']);
  const drop = new Set(
    state.posts
      .filter((post) => post.batchId === batch.id && !keep.has(post.status))
      .map((post) => post.id),
  );
  if (!drop.size) return;
  state.posts = state.posts.filter((post) => !drop.has(post.id));
  batch.postIds = batch.postIds.filter((id) => !drop.has(id));
}

export function processBatch(state, batchId, actor = 'owner') {
  const operation = processBatchFlow(state, batchId, actor);
  let step = operation.next();
  while (!step.done) step = operation.next();
  return step.value;
}

/** Hydrate only the selected private photo before each synchronous render. */
export async function processBatchWithPrivateBank(state, batchId, actor, loadPhoto) {
  const operation = processBatchFlow(state, batchId, actor);
  let step = operation.next();
  while (!step.done) {
    await loadPhoto(step.value);
    step = operation.next();
  }
  return step.value;
}

function* processBatchFlow(state, batchId, actor) {
  const batch = findBatch(state, batchId);
  batch.status = 'processing';
  batch.missing = [];
  attachImageBank(state, batch);
  clearRegenerablePosts(state, batch);
  const batchPhotos = batch.mediaIds.map((id) => state.media.find((row) => row.id === id)).filter(Boolean);
  const photos = combinePrivateBankPhotos(batchPhotos, state.media);
  const texts = batch.textIds.map((id) => state.texts.find((row) => row.id === id)).filter(Boolean);
  const mode = batch.sourceMode || 'combined';
  if (!photos.length) batch.missing.push('Geen foto’s aangeleverd.');
  if (mode !== 'website' && !texts.length) batch.missing.push('Geen teksten aangeleverd.');
  if (mode !== 'owner') {
    const currentLibrary=inventoryWebsiteContent();
    // Refilling should not invalidate the historical records of past posts.
    const synced=batch.automaticRefill
      ? (state.contentLibrary=currentLibrary,state.contentSyncedAt=nowIso(),{changed:[],stalePosts:[]})
      : syncContentLibrary(state,currentLibrary);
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

  const target = Math.min(batch.requestedCount, 20);
  const formatTargets=batch.formatMix?allocateMix(target,batch.formatMix):null;
  const audiences = audiencePlan(target, batch.walkerShare, batch.providerShare);
  const otherStock = recentComparablePosts(state, batch.id).filter(p => p.batchId !== batch.id);
  const used = new Set(otherStock.map(p => p.sourcePhotoId).filter(Boolean));
  const usedTexts = new Set();
  const usedTopics = new Map(otherStock.filter(p => p.topicId).map(p => [p.topicId, 2]));
  const usedCtas = new Map();
  const usedFacts = [];
  const language = batch.language || 'nl';
  const logo = fileURLToPath(new URL('../../../public/brand/logo-horizontal.png', import.meta.url));
  loadContentMachineLogo('horizontalPng');
  const created = [];
  const topicCursor = { walker: 0, provider: 0 };

  const reviewPosts = [];
  const walkerTarget = audiences.filter((item) => item === 'walker').length;
  const providerTarget = audiences.filter((item) => item === 'provider').length;
  const done = { walker: 0, provider: 0 };
  for (let index = 0; created.length < target && reviewPosts.length < target && index < target * 6; index += 1) {
    const planned = audiences[Math.min(reviewPosts.length, audiences.length - 1)] === 'provider' ? 'provider' : 'walker';
    const audience = planned === 'walker' && done.walker >= walkerTarget
      ? 'provider'
      : planned === 'provider' && done.provider >= providerTarget
        ? 'walker'
        : planned;
    const otherAudience = audience === 'walker' ? 'provider' : 'walker';
    const preferred=formatTargets?Object.keys(formatTargets).filter(k=>formatTargets[k]>created.filter(p=>p.format===k).length).sort((a,b)=>(formatTargets[b]-created.filter(p=>p.format===b).length)-(formatTargets[a]-created.filter(p=>p.format===a).length)):[];
    const topic = preferred.reduce((found,f)=>found||nextTopic(audience,topicCursor,usedTopics,usedCtas,created,f),null) || nextTopic(audience, topicCursor, usedTopics, usedCtas, created)
      || nextTopic(otherAudience, topicCursor, usedTopics, usedCtas, created);
    if (!topic) {
      batch.missing.push('Geen vrij onderwerp meer.');
      break;
    }
    const topicAudience = topic.audience;
    if (done[topicAudience] >= (topicAudience === 'walker' ? walkerTarget : providerTarget)) {
      usedTopics.set(topic.id, 2);
      continue;
    }
    const source = mode === 'owner' ? null : findLibrarySource(state.contentLibrary, topic, language);
    const ownerText = mode === 'website' ? null : (
      texts.find((row) => !usedTexts.has(row.id) && (row.audience === topicAudience || row.audience === 'mixed'))
      || texts.find((row) => row.audience === topicAudience || row.audience === 'mixed')
      || null
    );
    const fact = topic.captionBody
      ? ''
      : (pickFact(source?.text || '', topic.keywords, topic.opening, usedFacts) || pickFact(ownerText?.body || '', topic.keywords, topic.opening));
    if (!topic.captionBody && !fact) {
      usedTopics.set(topic.id, 2);
      batch.missing.push(`Geen bruikbare bronzin voor ${topic.id}.`);
      continue;
    }
    if (mode !== 'owner' && !source) {
      usedTopics.set(topic.id, 2);
      batch.missing.push(`Geen websitebron voor ${topic.id}.`);
      continue;
    }
    if (ownerText) usedTexts.add(ownerText.id);
    if (fact) usedFacts.push(fact);
    const headline = topic.headline;
    const recentHeadlines = recentComparablePosts(state, batch.id, created);
    if (created.some((post) => nearlySame(post.headline, headline)) || recentHeadlines.some((post) => post.batchId !== batch.id && nearlySame(post.headline, headline))) {
      usedTopics.set(topic.id, 2);
      continue;
    }
    const format = formatForTopic(topic.id);
    const previousPhotoId = [...created].reverse().find((item) => item.format === 'photo' && item.sourcePhotoId)?.sourcePhotoId || null;
    const eligiblePhotos=combinePrivateBankPhotos(batchPhotos, state.media, topicAudience);
    // Carousel covers only use verified owned AI illustrations; retain a clean graphic fallback.
    const matchedPreview = format === 'photo' || format === 'carousel'
      ? matchRelevantPhoto(format === 'carousel' ? eligiblePhotos.filter(aiBankCandidate) : eligiblePhotos, topic.photoTags, used, { allowReuse: false, previousPhotoId })
      : null;
    const caption = socialCaption(topic, matchedPreview?.photo, `${topic.opening} ${fact}`);
    const sources = [
      ...(source ? [{
        type: 'website',
        sourceId: source.sourceId,
        url: source.url,
        file: source.file,
        language: source.language,
        title: source.title,
        topic: source.topic,
        contentHash: source.contentHash,
        text: source.title,
      }] : []),
      ...(ownerText ? [{ type: 'owner_text', sourceId: ownerText.id, text: ownerText.body }] : []),
    ];
    const matched = matchedPreview;
    const platform = batch.platformMode === 'mixed' && reviewPosts.length % 2 === 1 ? 'facebook' : 'instagram';
    const variant = topic.variant;
    const template = templateFor(topicAudience, platform, 'portrait', variant);
    const post = {
      id: randomUUID(),
      brandId: BRAND_ID,
      batchId: batch.id,
      caption,
      headline,
      support: '',
      cta: topic.captionCta,
      visualCta: topic.cta,
      variant,
      language,
      audience: topicAudience,
      pillar: topic.pillar,
      topicId: topic.id,
      format,
      goal: topic.goal,
      platforms: [platform],
      media: [],
      sourcePhotoId: null,
      sourceTextId: ownerText?.id || null,
      sourceText: [source?.text, ownerText?.body].filter(Boolean).join(' '),
      sources,
      sourceMode: mode,
      websiteSourceId: source?.sourceId || null,
      websiteUrl: source?.url || null,
      websiteHash: source?.contentHash || null,
      angle: topic.id,
      ownerText: ownerText?.body || null,
      photoFilename: null,
      warnings: source ? assessWebsiteText(source.text).warnings : [],
      staleSource: false,
      rightsStatus: null,
      rightsConfirmed: false,
      template,
      renderPath: null,
      renderHash: null,
      renderUrl: null,
      visualGate: { ok: false, errors: ['Nog niet gerenderd.'] },
      photoRelevance: { ok: false, hits: [], score: 0 },
      contentGate: { ok: false, errors: [] },
      contentVersion: 1,
      approvedContentVersion: null,
      status: 'draft',
      scheduledAt: null,
      actor,
      history: [{ at: nowIso(), actor, action: 'batch_generated' }],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    if (format === 'carousel' || format === 'graphic') {
      const coverPhoto = format === 'carousel' ? matched?.photo : null;
      if (coverPhoto) {
        if (privateBankObjectName(coverPhoto)) yield coverPhoto;
        if (!batch.mediaIds.includes(coverPhoto.id)) batch.mediaIds.push(coverPhoto.id);
        used.add(coverPhoto.id);
        coverPhoto.useCount += 1;
        post.sourcePhotoId=coverPhoto.id;
        post.media=[coverPhoto.id];
        post.photoFilename=coverPhoto.filename;
        post.rightsStatus=coverPhoto.rightsStatus;
        post.rightsConfirmed=coverPhoto.rightsConfirmed===true;
        post.rightsAudit=coverPhoto.rightsAudit;
        post.photoRelevance=matched.relevance;
      }
      const rendered = renderFormatPost(state, batch, post, topic, logo, actor, created, reviewPosts, done, usedTopics, usedCtas, coverPhoto);
      if (rendered) continue;
    }

    if (!matched) {
      post.status = 'needs_media';
      post.history.push({ at: nowIso(), actor, action: 'needs_media', topic: topic.id });
      post.contentGate = assessContentQuality(post, { recent: recentComparablePosts(state, batch.id) });
      state.posts.unshift(post);
      batch.postIds.push(post.id);
      created.push(post);
      batch.missing.push(`Geen passende foto voor ${topic.id}.`);
      usedTopics.set(topic.id, (usedTopics.get(topic.id) || 0) + 1);
      continue;
    }

    const photo = matched.photo;
    if (privateBankObjectName(photo)) yield photo;
    if (!batch.mediaIds.includes(photo.id)) batch.mediaIds.push(photo.id);
    used.add(photo.id);
    photo.useCount += 1;
    const renderName = `${batch.id}-${created.length + 1}.png`;
    const renderPath = getStorage().writeRender(renderName, Buffer.from(''));
    let visualGate;
    try {
      visualGate = renderImage({
        photo: photo.originalPath,
        logo,
        out: renderPath,
        width: template.width,
        height: template.height,
        headline,
        support: '',
        cta: topic.cta,
        audience: topicAudience,
        template: template.kind || topicAudience,
        variant,
        language,
        rightsConfirmed: photo.rightsConfirmed === true,
        focusX: photo.focusX ?? 0.5,
        focusY: photo.focusY ?? 0.48,
      });
    } catch (error) {
      visualGate = error.gate || { ok: false, errors: [error instanceof Error ? error.message : 'Rendering mislukt.'] };
    }
    post.media = [photo.id];
    post.sourcePhotoId = photo.id;
    post.photoFilename = photo.filename;
    post.rightsStatus = photo.rightsStatus;
    post.rightsConfirmed = photo.rightsConfirmed === true;
    post.rightsAudit = photo.rightsAudit || unverifiedRightsAudit();
    post.photoRelevance = matched.relevance;
    post.visualGate = visualGate;
    post.renderPath = renderPath;
    post.renderHash = sha256(getStorage().read(renderPath));
    post.renderUrl = `/api/social-media?kind=render&id=${encodeURIComponent(renderName)}`;
    post.contentGate = assessContentQuality(post, { recent: recentComparablePosts(state, batch.id, created) });
    state.posts.unshift(post);
    batch.postIds.push(post.id);
    created.push(post);
    usedTopics.set(topic.id, (usedTopics.get(topic.id) || 0) + 1);
    usedCtas.set(topic.cta, (usedCtas.get(topic.cta) || 0) + 1);
    if (visualGate.ok && post.contentGate.ok) {
      submitForReview(state, post.id, actor);
      reviewPosts.push(post);
      done[topicAudience] += 1;
    } else {
      post.status = 'failed';
      post.history.push({
        at: nowIso(),
        actor,
        action: visualGate.ok ? 'content_gate_failed' : 'visual_gate_failed',
        errors: [...(visualGate.errors || []), ...(post.contentGate.errors || [])],
      });
    }
    if (source) {
      state.sourceUsage.unshift({
        sourceId: source.sourceId,
        topic: source.topic,
        angle: topic.id,
        contentHash: source.contentHash,
        postId: post.id,
        at: nowIso(),
      });
    }
  }

  if (!reviewPosts.length) batch.status = created.some((post) => post.status === 'needs_media') ? 'needs_input' : 'needs_input';
  else batch.status = 'ready_for_review';
  batch.updatedAt = nowIso();
  state.costLog.unshift({ at: nowIso(), batchId, aiCalls: 0, provider: null, euros: 0 });
  return { batch, posts: created };
}

function renderFormatAssets(post, topic, logo, renderPrefix, coverPhoto=null, existingCopy=false) {
  const slides = post.format === 'carousel' ? (existingCopy && post.slides?.length ? post.slides.map((s,i)=>({...s, headline:i===0?post.headline:s.headline, source:s.sourceUrl})) : CAROUSELS[topic.id]) : null;
  const graphic = post.format === 'graphic' ? GRAPHICS[topic.id] : null;
  if (post.format === 'carousel' && (!slides || slides.length < 3 || slides.length > 5)) return false;
  if (post.format === 'graphic' && !graphic) return false;
  if (!coverPhoto) {
    post.rightsStatus = 'not_required';
    post.rightsConfirmed = true;
    post.photoRelevance = { ok: true, hits: [], score: 0, note: 'Geen foto nodig voor dit formaat.' };
  }
  if (post.format === 'graphic') {
    const renderName = `${renderPrefix}.png`;
    const renderPath = getStorage().writeRender(renderName, Buffer.from(''));
    try {
      post.visualGate = renderGraphicImage({
        logo,
        out: renderPath,
        width: post.template.width,
        height: post.template.height,
        headline: existingCopy?post.headline:graphic.headline,
        items: graphic.items,
        kicker: graphic.kicker,
        cta: topic.cta,
        sourceLabel: '',
        format: 'graphic',
      });
    } catch (error) {
      post.visualGate = error.gate || { ok: false, errors: [error instanceof Error ? error.message : 'Rendering mislukt.'] };
    }
    post.headline = existingCopy?post.headline:graphic.headline;
    post.renderPath = renderPath;
    post.renderHash = sha256(getStorage().read(renderPath));
    post.renderUrl = `/api/social-media?kind=render&id=${encodeURIComponent(renderName)}`;
  } else {
    post.slides = slides.map((slide, index) => {
      const renderName = `${renderPrefix}-slide-${index + 1}.png`;
      const renderPath = getStorage().writeRender(renderName, Buffer.from(''));
      let visualGate;
      try {
        visualGate = renderGraphicImage({
          logo,
          out: renderPath,
          width: post.template.width,
          height: post.template.height,
          headline: slide.headline,
          body: slide.body,
          items: [],
          cta: topic.cta,
          sourceLabel: '',
          format: 'carousel',
          slideIndex:index,
          slideCount:slides.length,
          photo:index===0 && coverPhoto ? coverPhoto.originalPath : undefined,
        });
      } catch (error) {
        visualGate = error.gate || { ok: false, errors: [error instanceof Error ? error.message : 'Rendering mislukt.'] };
      }
      return {
        index,
        headline: slide.headline,
        body: slide.body,
        sourceUrl: slide.source,
        ...(index===0 && coverPhoto ? {sourcePhotoId:coverPhoto.id,media:[coverPhoto.id]} : {}),
        renderPath,
        renderUrl: `/api/social-media?kind=render&id=${encodeURIComponent(renderName)}`,
        visualGate,
        reviewStatus: 'pending_review',
      };
    });
    post.headline = slides[0].headline;
    post.renderPath = post.slides[0].renderPath;
    post.renderUrl = post.slides[0].renderUrl;
    post.renderHash = sha256(getStorage().read(post.renderPath));
    post.visualGate = {
      ok: post.slides.every((slide) => slide.visualGate?.ok === true),
      errors: post.slides.flatMap((slide) => slide.visualGate?.errors || []),
      engine: 'v3.0.0',
    };
  }
  return true;
}

function renderFormatPost(state, batch, post, topic, logo, actor, created, reviewPosts, done, usedTopics, usedCtas, coverPhoto=null) {
  if(!renderFormatAssets(post,topic,logo,`${batch.id}-${created.length + 1}`,coverPhoto)) return false;
  post.contentGate = assessContentQuality(post, { recent: recentComparablePosts(state, post.batchId, created) });
  state.posts.unshift(post);
  batch.postIds.push(post.id);
  created.push(post);
  usedTopics.set(topic.id, (usedTopics.get(topic.id) || 0) + 1);
  usedCtas.set(topic.cta, (usedCtas.get(topic.cta) || 0) + 1);
  if (post.visualGate.ok && post.contentGate.ok) {
    submitForReview(state, post.id, actor);
    reviewPosts.push(post);
    done[topic.audience] += 1;
  } else {
    post.status = 'failed';
    post.history.push({ at: nowIso(), actor, action: 'content_gate_failed', errors: [...(post.visualGate.errors || []), ...(post.contentGate.errors || [])] });
  }
  return true;
}

function nextTopic(audience, cursor, usedTopics, usedCtas, created, preferredFormat=null) {
  const topics = topicsFor(audience);
  for (let step = 0; step < topics.length; step += 1) {
    const topic = topics[(cursor[audience] + step) % topics.length];
    if (preferredFormat && formatForTopic(topic.id)!==preferredFormat) continue;
    if ((usedTopics.get(topic.id) || 0) >= 1) continue;
    if ((usedCtas.get(topic.cta) || 0) >= 2) continue;
    if (created.some((post) => nearlySame(post.headline, topic.headline))) continue;
    cursor[audience] = (cursor[audience] + step + 1) % topics.length;
    return topic;
  }
  return null;
}

function findLibrarySource(library, topic, language) {
  const items = (library || []).filter((item) => item.socialEligible && item.language === language && item.text.length > 40);
  for (const key of topic.sources) {
    const found = items.find((item) => item.topic === key || item.topic.includes(key) || item.sourceId.includes(key));
    if (found) return found;
  }
  return null;
}

function pickFact(text, keywords, opening = '', usedFacts = []) {
  const assessed = assessWebsiteText(text);
  const sentences = assessed.text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.replace(/\s+/g, ' ').trim()).filter((sentence) => (
    sentence.length > 40 && sentence.length < 180 && /[.!]$/.test(sentence) && !sentence.endsWith('?')
  ));
  const usable = sentences.filter((sentence) => {
    if (/\b(20\d{2}|januari|februari|maart|april|mei|juni|juli|augustus)\b/i.test(sentence)) return false;
    if (opening && similarity(sentence, opening) >= 0.45) return false;
    if (usedFacts.some((fact) => nearlySame(fact, sentence))) return false;
    return true;
  });
  const matched = usable.find((sentence) => keywords.some((keyword) => sentence.toLowerCase().includes(keyword)));
  return matched || '';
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
  if ((post.format === 'carousel' || post.format === 'graphic') && !post.sourcePhotoId) return true;
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  return assessPhotoRights(photo).ok;
}

export function recordRightsAudit(state, mediaId, audit, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag rechten vastleggen.');
  const photo = state.media.find((row) => row.id === mediaId);
  if (!photo) throw new Error('Foto niet gevonden.');
  const next = { ...unverifiedRightsAudit(), ...audit };
  if (!['verified', 'review_required', 'blocked'].includes(next.status)) {
    throw new Error('Rechtenstatus moet verified, review_required of blocked zijn.');
  }
  if (!next.fileHash) next.fileHash = photo.hash;
  const assessed = assessPhotoRights({ ...photo, rightsAudit: next });
  if (next.status === 'verified' && !assessed.ok) throw new Error(assessed.reason);
  photo.rightsAudit = assessed.ok ? { ...next, status: 'verified', flag: null, reason: '' } : { ...next, flag: next.flag || 'rights_unverified' };
  photo.rightsStatus = assessed.ok ? 'verified' : (next.status === 'review_required' ? 'review_required' : 'rights_unverified');
  for (const post of state.posts.filter((row) => row.sourcePhotoId === photo.id)) {
    post.rightsAudit = photo.rightsAudit;
    post.rightsStatus = photo.rightsStatus;
    if (post.status === 'approved' || post.status === 'scheduled') {
      post.status = 'pending_review';
      post.approvedContentVersion = null;
      post.approvedRenderHash = null;
      post.instagramApproval = null;
      post.scheduledAt = null;
      post.history.push({ at: new Date().toISOString(), actor, action: 'rights_audit_changed' });
    }
  }
  return photo;
}

function postBlocked(state, post) {
  return (post.warnings && post.warnings.length) || post.staleSource || !photoRightsOk(state, post) || post.visualGate?.ok !== true || post.contentGate?.ok === false;
}

function recordApproval(state, post, actor, batchId, readRender) {
  post.approvedContentVersion = post.contentVersion;
  post.approvedRenderHash = post.renderHash;
  recordPublicationSnapshot(state, post, actor, readRender);
  state.approvalLog.unshift({
    user: actor,
    at: nowIso(),
    contentVersion: post.contentVersion,
    batchId,
    action: 'approved',
    postId: post.id,
  });
}

export function reviewCarouselSlide(state, postId, slideIndex, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag een slide beoordelen.');
  const post = state.posts.find((row) => row.id === postId);
  if (!post || post.format !== 'carousel') throw new Error('Carrousel niet gevonden.');
  const slide = post.slides?.[slideIndex];
  if (!slide) throw new Error('Slide niet gevonden.');
  if (slide.visualGate?.ok !== true) throw new Error('Deze slide is niet goed gerenderd.');
  slide.reviewStatus = 'approved';
  post.history.push({ at: nowIso(), actor, action: 'slide_approved', slide: slideIndex });
  return slide;
}

export function approveBatchPost(state, postId, actor = 'owner', acknowledgeWarnings = false, readRender) {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag goedkeuren.');
  const post = state.posts.find((row) => row.id === postId);
  if (!post) throw new Error('Post niet gevonden.');
  if (post.status !== 'pending_review') throw new Error('Alleen een post in review kan worden goedgekeurd.');
  if (post.staleSource) throw new Error('Bron is gewijzigd. Controleer de post opnieuw.');
  if (!photoRightsOk(state, post)) throw new Error(assessPhotoRights(state.media.find((row) => row.id === post.sourcePhotoId)).reason || 'Fotorechten zijn niet aantoonbaar vastgelegd.');
  if (post.format === 'carousel') {
    for (const [index, slide] of (post.slides || []).entries()) {
      if (slide.reviewStatus !== 'approved') reviewCarouselSlide(state, post.id, index, actor);
    }
  }
  if (post.visualGate?.ok !== true) throw new Error(post.visualGate?.errors?.join(' ') || 'Visuele kwaliteitscontrole is niet geslaagd.');
  if (post.contentGate && post.contentGate.ok !== true) throw new Error(post.contentGate.errors?.join(' ') || 'Inhoudelijke kwaliteitscontrole is niet geslaagd.');
  if (post.warnings?.length && !acknowledgeWarnings) {
    throw new Error('Deze post heeft waarschuwingen. Bevestig die eerst.');
  }
  approvePost(state, post.id, actor, 'Individuele goedkeuring');
  recordApproval(state, post, actor, post.batchId, readRender);
  const batch = findBatch(state, post.batchId);
  batch.status = batch.postIds.some(id => state.posts.find(p=>p.id === id)?.status === 'pending_review') ? 'partially_approved' : 'approved';
  batch.updatedAt = nowIso();
  return post;
}

export function approveBatchPosts(state, batchId, postIds, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag goedkeuren.');
  const batch = findBatch(state, batchId);
  const ids = Array.isArray(postIds) ? [...new Set(postIds)] : batch.postIds;
  if (!ids.length) return {batch,approved:[],blocked:[]};
  const approved = [];
  for (const id of ids) {
    const post = state.posts.find((row) => row.id === id);
    if (!post || post.batchId !== batchId) continue;
    if (post.status !== 'pending_review' || postBlocked(state, post)) continue;
    if (post.format === 'carousel') {
      for (const [index, slide] of (post.slides || []).entries()) {
        if (slide.reviewStatus !== 'approved') reviewCarouselSlide(state, post.id, index, actor);
      }
    }
    approvePost(state, post.id, actor, 'Batchgoedkeuring');
    recordApproval(state, post, actor, batchId);
    approved.push(post.id);
  }
  const pending = batch.postIds.filter((id) => state.posts.find((post) => post.id === id)?.status === 'pending_review');
  batch.status = pending.length ? 'partially_approved' : 'approved';
  batch.updatedAt = nowIso();
  return { batch, approved, blocked: ids.filter((id) => !approved.includes(id)) };
}

export function scheduleBatch(state, batchId, actor = 'owner', settings=null) {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag inplannen.');
  const batch = findBatch(state, batchId);
  const approved = batch.postIds
    .map((id) => state.posts.find((post) => post.id === id))
    .filter((post) => post && post.status === 'approved' && post.visualGate?.ok === true && photoRightsOk(state, post));
  const rightsBlocked = batch.postIds
    .map((id) => state.posts.find((post) => post.id === id))
    .filter((post) => post && post.status === 'approved' && !photoRightsOk(state, post));
  if (rightsBlocked.length) {
    batch.missing = [...(batch.missing || []), `${rightsBlocked.length} goedgekeurde posts hebben geen aantoonbare fotorechten.`];
  }
  const existing = state.posts.map((post) => post.scheduledAt).filter(Boolean);
  const slots = planSlots(batch.periodStart, batch.periodEnd, approved.length, existing, settings ? {...settings,earliest:nowIso()} : null);
  approved.forEach((post, index) => {
    if (!slots[index]) return;
    schedulePost(state, post.id, slots[index], actor);
  });
  const unscheduled = approved.filter((post) => post.status !== 'scheduled');
  if (unscheduled.length) {
    batch.missing = [...(batch.missing || []), `Onvoldoende vrije tijdslots voor ${unscheduled.length} goedgekeurde posts.`];
  }
  if (unscheduled.length || rightsBlocked.length) {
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
  post.instagramApproval = null;
  post.scheduledAt = null;
  if (post.visualGate && post.visualGate.ok !== true) post.status = 'failed';
  else if (post.status === 'failed' && post.visualGate?.ok) post.status = 'pending_review';
  else if (post.status !== 'rejected') post.status = 'pending_review';
  post.history.push({ at: nowIso(), actor, action, contentVersion: post.contentVersion });
  post.updatedAt = nowIso();
}

function rerenderPost(state, post) {
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  if(post.format==='carousel'||post.format==='graphic'){
    const topic={id:post.topicId,cta:post.visualCta,audience:post.audience};
    const logo=fileURLToPath(new URL('../../../public/brand/logo-horizontal.png',import.meta.url));
    if(post.sourcePhotoId && (!photo || !assessPhotoRights(photo).ok)) throw new Error('Fotorechten niet geverifieerd.');
    if(!renderFormatAssets(post,topic,logo,`${post.batchId}-edit-${randomUUID()}`,photo||null,true)) throw new Error('Carrousel of graphic ontbreekt.');
    return;
  }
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
  post.rightsAudit = photo.rightsAudit || unverifiedRightsAudit();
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

/** Explicit owner regeneration: older text-only carousels can get an owned AI cover. */
export async function regenerateBatchPostWithPrivateBank(state,postId,actor,loadPhoto) {
  const post=state.posts.find(row=>row.id===postId);
  if(!post?.batchId)throw new Error('Batchpost niet gevonden.');
  if(actor!=='owner'||post.instagramPublication||['published','simulated'].includes(post.status))throw new Error('Deze post kan niet opnieuw worden gegenereerd.');
  let photo=state.media.find(row=>row.id===post.sourcePhotoId);
  if(post.format==='carousel'&&!photo){
    const topic=TOPICS.find(t=>t.id===post.topicId);
    if(topic){
      const used=new Set(state.posts.filter(p=>p.id!==post.id&&p.status!=='rejected').map(p=>p.sourcePhotoId).filter(Boolean));
      const candidate=matchRelevantPhoto(combinePrivateBankPhotos([],state.media,post.audience).filter(aiBankCandidate),topic.photoTags,used,{allowReuse:false});
      if(candidate){
        photo=candidate.photo;
        if(privateBankObjectName(photo))await loadPhoto(photo);
        post.sourcePhotoId=photo.id;post.media=[photo.id];post.photoFilename=photo.filename;
        post.rightsStatus=photo.rightsStatus;post.rightsConfirmed=photo.rightsConfirmed===true;post.rightsAudit=photo.rightsAudit;
        post.photoRelevance=candidate.relevance;photo.useCount+=1;
        const batch=findBatch(state,post.batchId);
        if(!batch.mediaIds.includes(photo.id))batch.mediaIds.push(photo.id);
        return regenerateBatchPost(state,postId,actor);
      }
    }
  }
  if(privateBankObjectName(photo))await loadPhoto(photo);
  return regenerateBatchPost(state,postId,actor);
}

export function regenerateBatchPost(state, postId, actor = 'owner') {
  const post = state.posts.find((row) => row.id === postId);
  if (!post?.batchId) throw new Error('Batchpost niet gevonden.');
  const text = state.texts.find((row) => row.id === post.sourceTextId);
  const photo = state.media.find((row) => row.id === post.sourcePhotoId);
  const editorialTopic=TOPICS.find(t=>t.id===post.topicId);
  if (editorialTopic) {
    post.caption=socialCaption(editorialTopic, photo);
    post.headline=editorialTopic.headline;
    post.cta=editorialTopic.captionCta;
    post.visualCta=editorialTopic.cta;
    post.support='';
    if (post.format==='carousel'||post.format==='graphic') {
      if(post.sourcePhotoId && (!photo||!assessPhotoRights(photo).ok)) throw new Error('Fotorechten niet geverifieerd.');
      const logo=fileURLToPath(new URL('../../../public/brand/logo-horizontal.png',import.meta.url));
      if(!renderFormatAssets(post,editorialTopic,logo,`${post.batchId}-regen-${randomUUID()}`,photo||null)) throw new Error('Carrousel of graphic ontbreekt.');
    } else {
      if(!photo)throw new Error('Bronmateriaal ontbreekt.');
      rerenderPost(state,post);
    }
    post.contentGate=assessContentQuality(post,{recent:recentComparablePosts(state,post.batchId)});
    invalidateApproval(post,actor,'regenerated');
    return post;
  }
  if (post.format === 'carousel' || post.format === 'graphic') throw new Error('Onderwerp ontbreekt; kies een nieuwe conceptpost.');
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
  const editorialTopic=TOPICS.find(t=>t.id===post.topicId);
  if(editorialTopic){
    const photo=state.media.find(row=>row.id===post.sourcePhotoId);
    post.caption=socialCaption(editorialTopic,photo);
    post.headline=editorialTopic.headline;
    post.cta=editorialTopic.captionCta;
    post.visualCta=editorialTopic.cta;
  }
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

