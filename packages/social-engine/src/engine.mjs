/** Limited social publishing engine for VierdaagseLogeren.nl.
 *  Content and brand files stay in this repository. Live Meta calls stay off
 *  unless SOCIAL_LIVE_PUBLISH=1 and owner-approved tokens exist.
 */

import { randomUUID } from 'node:crypto';
import { unifiedConfigured } from './instagram-unified.mjs';
import { assessPhotoRights } from './rights.mjs';
import { buildInstagramPublishCalls, instagramCredentials, publishInstagramImage } from './instagram.mjs';
import { loadBrandConfig } from './brand-config.mjs';
import {
  BRAND_ASSETS,
  assertNoGeneratedLogo,
  brandAbsoluteUrl,
  isOfficialBrandAsset,
  loadContentMachineLogo,
  officialBrandAssetPath,
} from '../../../src/lib/brand-assets.mjs';

export const BRAND_ID = loadBrandConfig().brandId;
export const PLATFORMS = Object.freeze(['facebook', 'instagram']);
export const STATUSES = Object.freeze([
  'draft',
  'pending_review',
  'approved',
  'scheduled',
  'published_simulated',
  'published',
  'rejected',
  'failed',
]);

const TRANSITIONS = Object.freeze({
  draft: new Set(['pending_review', 'rejected', 'failed']),
  pending_review: new Set(['approved', 'rejected', 'draft', 'failed']),
  approved: new Set(['scheduled', 'draft']),
  scheduled: new Set(['published_simulated', 'published', 'failed', 'approved']),
  published_simulated: new Set(),
  published: new Set(),
  rejected: new Set(['draft']),
  failed: new Set(['scheduled', 'draft', 'pending_review']),
});

export function emptyState() {
  return {
    brandId: BRAND_ID,
    ideas: [],
    posts: [],
    publishLog: [],
    batches: [],
    media: [],
    texts: [],
    approvalLog: [],
    costLog: [],
    contentLibrary: [],
    sourceUsage: [],
    contentSyncedAt: null,
  };
}

export function officialStudioAssets() {
  return [
    { key: 'horizontalPng', path: loadContentMachineLogo('horizontalPng'), label: 'Officieel horizontaal logo' },
    { key: 'ogImage', path: officialBrandAssetPath(BRAND_ASSETS.ogImage), label: 'Officieel Open Graph-beeld' },
    { key: 'icon512', path: officialBrandAssetPath(BRAND_ASSETS.icon512), label: 'Officieel icoon 512' },
  ];
}

function nowIso(now = new Date()) {
  return now.toISOString();
}

function requireText(value, field, max) {
  const text = String(value || '').trim();
  if (!text) throw new Error(`${field} is verplicht.`);
  if (text.length > max) throw new Error(`${field} is te lang.`);
  assertNoGeneratedLogo(text);
  return text;
}

function requirePlatforms(platforms) {
  const list = Array.isArray(platforms) ? platforms : [];
  const unique = [...new Set(list)];
  if (!unique.length) throw new Error('Kies Facebook, Instagram of beide.');
  for (const platform of unique) {
    if (!PLATFORMS.includes(platform)) throw new Error(`Onbekend kanaal: ${platform}`);
  }
  return unique;
}

function requireMedia(paths, platforms) {
  const media = Array.isArray(paths) ? paths : [];
  if (platforms.includes('instagram') && media.length === 0) {
    throw new Error('Instagram vereist een officieel merkbeeld.');
  }
  return media.map((path) => {
    assertNoGeneratedLogo(path);
    if (!isOfficialBrandAsset(path)) throw new Error(`Unofficial brand asset: ${path}`);
    return officialBrandAssetPath(path);
  });
}

function findPost(state, id) {
  const post = state.posts.find((row) => row.id === id);
  if (!post) throw new Error('Post niet gevonden.');
  return post;
}

function transition(post, next) {
  const allowed = TRANSITIONS[post.status];
  if (!allowed || !allowed.has(next)) {
    throw new Error(`Status ${post.status} kan niet naar ${next}.`);
  }
  post.status = next;
  post.updatedAt = nowIso();
}

export function createIdea(state, input, actor = 'owner') {
  const idea = {
    id: randomUUID(),
    brandId: BRAND_ID,
    title: requireText(input.title, 'Titel', 160),
    notes: String(input.notes || '').trim().slice(0, 2000),
    actor,
    createdAt: nowIso(),
  };
  state.ideas.unshift(idea);
  return idea;
}

export function createDraft(state, input, actor = 'owner') {
  const platforms = requirePlatforms(input.platforms);
  const media = requireMedia(input.media || [loadContentMachineLogo('horizontalPng')], platforms);
  const post = {
    id: randomUUID(),
    brandId: BRAND_ID,
    ideaId: input.ideaId || null,
    caption: requireText(input.caption, 'Tekst', 2200),
    platforms,
    media,
    status: 'draft',
    scheduledAt: null,
    actor,
    history: [{ at: nowIso(), actor, action: 'draft_created' }],
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  state.posts.unshift(post);
  return post;
}

export function submitForReview(state, id, actor = 'owner') {
  const post = findPost(state, id);
  transition(post, 'pending_review');
  post.history.push({ at: nowIso(), actor, action: 'submitted' });
  return post;
}

function batchRightsOk(state, post) {
  if (post.format === 'carousel' || post.format === 'graphic') return true;
  if (!post.batchId && !post.sourcePhotoId) return true;
  const photo = (state.media || []).find((row) => row.id === post.sourcePhotoId);
  return assessPhotoRights(photo).ok;
}

export function approvePost(state, id, actor = 'owner', comment = '') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag goedkeuren.');
  const post = findPost(state, id);
  if (!batchRightsOk(state, post)) throw new Error('Fotorechten zijn niet aantoonbaar vastgelegd.');
  transition(post, 'approved');
  post.history.push({ at: nowIso(), actor, action: 'approved', comment: String(comment || '').slice(0, 500) });
  return post;
}

export function rejectPost(state, id, actor = 'owner', comment = '') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag afkeuren.');
  const post = findPost(state, id);
  transition(post, 'rejected');
  post.history.push({ at: nowIso(), actor, action: 'rejected', comment: String(comment || '').slice(0, 500) });
  return post;
}

export function schedulePost(state, id, scheduledAt, actor = 'owner') {
  if (actor !== 'owner') throw new Error('Alleen de eigenaar mag inplannen.');
  const post = findPost(state, id);
  if (post.status !== 'approved') {
    throw new Error('Eerst goedkeuren, daarna inplannen.');
  }
  if (!batchRightsOk(state, post)) throw new Error('Fotorechten zijn niet aantoonbaar vastgelegd.');
  const when = new Date(scheduledAt);
  if (Number.isNaN(when.getTime())) throw new Error('Ongeldige plantijd.');
  transition(post, 'scheduled');
  post.scheduledAt = when.toISOString();
  post.history.push({ at: nowIso(), actor, action: 'scheduled', scheduledAt: post.scheduledAt });
  return post;
}

export function buildSimulatedGraphCalls(post) {
  const imagePath = post.renderUrl || post.media[0];
  const imageUrl = post.renderUrl || brandAbsoluteUrl(imagePath);
  const calls = [];
  if (post.platforms.includes('facebook')) {
    calls.push({
      platform: 'facebook',
      method: 'POST',
      url: 'https://graph.facebook.com/v25.0/{page-id}/photos',
      body: { url: imageUrl, message: post.caption },
      live: false,
    });
  }
  if (post.platforms.includes('instagram')) {
    calls.push(...buildInstagramPublishCalls({ ...post, renderUrl: imageUrl }));
  }
  return calls;
}

export async function publishDue(state, now = new Date(), actor = 'system') {
  const live = process.env.SOCIAL_LIVE_PUBLISH === '1';
  if (live && unifiedConfigured()) {
    throw new Error('Unified Login-publicatie is nog niet vrijgegeven.');
  }
  if (live && !instagramCredentials()) {
    throw new Error('Live publicatie vraagt eerst een gekoppeld Instagram-account @vierdaagselogeren.');
  }
  const due = state.posts.filter((post) => post.status === 'scheduled' && post.scheduledAt && new Date(post.scheduledAt) <= now);
  const results = [];
  for (const post of due) {
    if (state.publishLog.some((entry) => entry.postId === post.id)) {
      post.status = 'failed';
      post.history.push({ at: nowIso(now), actor, action: 'duplicate_publish_blocked' });
      continue;
    }
    if (post.batchId && !post.renderPath) {
      post.status = 'failed';
      post.history.push({ at: nowIso(now), actor, action: 'missing_render' });
      continue;
    }
    if (post.batchId && (post.approvedContentVersion !== post.contentVersion || post.staleSource || !batchRightsOk(state, post))) {
      post.status = 'failed';
      post.history.push({ at: nowIso(now), actor, action: 'invalid_approved_version' });
      continue;
    }
    if (live && post.platforms.includes('facebook')) {
      post.status = 'failed';
      post.history.push({ at: nowIso(now), actor, action: 'facebook_live_not_connected' });
      continue;
    }
    const calls = buildSimulatedGraphCalls(post);
    let liveIds = [];
    if (live && post.platforms.includes('instagram')) {
      const imageUrl = post.renderUrl && /^https:\/\//.test(post.renderUrl)
        ? post.renderUrl
        : (!post.batchId && post.media[0] ? brandAbsoluteUrl(post.media[0]) : '');
      if (!imageUrl) {
        post.status = 'failed';
        post.history.push({ at: nowIso(now), actor, action: 'instagram_image_not_public' });
        continue;
      }
      const published = await publishInstagramImage({
        imageUrl,
        caption: post.caption,
      });
      liveIds = [published.mediaId];
      for (const call of calls.filter((row) => row.platform === 'instagram')) call.live = true;
    }
    transition(post, live ? 'published' : 'published_simulated');
    const entry = {
      id: randomUUID(),
      postId: post.id,
      brandId: post.brandId,
      mode: live ? 'live' : 'simulated',
      live,
      actor,
      at: nowIso(now),
      calls,
      simulatedIds: live ? liveIds : calls.map((call, index) => `sim-${call.platform}-${index + 1}`),
      instagram: post.platforms.includes('instagram') ? loadBrandConfig().platforms.instagram.username : null,
    };
    post.history.push({ at: entry.at, actor, action: live ? 'published' : 'published_simulated' });
    state.publishLog.unshift(entry);
    results.push(entry);
  }
  syncSimulatedBatches(state, now);
  return results;
}

export function syncSimulatedBatches(state, now = new Date()) {
  for (const batch of state.batches || []) {
    const posts = batch.postIds.map((id) => state.posts.find((post) => post.id === id)).filter(Boolean);
    if (posts.length && posts.every((post) => post.status === 'published_simulated' || post.status === 'published')) {
      batch.status = posts.every((post) => post.status === 'published') ? 'published' : 'simulated';
      batch.updatedAt = nowIso(now);
    }
  }
  return state;
}

export function calendarItems(state) {
  return state.posts
    .filter((post) => post.scheduledAt || post.status === 'published_simulated' || post.status === 'published')
    .map((post) => ({
      id: post.id,
      caption: post.caption,
      status: post.status,
      platforms: post.platforms,
      scheduledAt: post.scheduledAt,
      media: post.media,
    }))
    .sort((a, b) => String(a.scheduledAt || '').localeCompare(String(b.scheduledAt || '')));
}
