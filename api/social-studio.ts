import { basename } from 'node:path';
import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';
import { remoteStoreEnabled, hydratePrivateBankPhoto } from '../packages/social-engine/src/remote-store.mjs';
import { SETTINGS_ID,machineSettings,proposedBatch } from '../packages/social-engine/src/machine-settings.mjs';
import { dashboardInfrastructureEnabled } from '../packages/social-engine/src/unified-publisher.mjs';
import {
  approveBatchPost,
  approveBatchPosts,
  createBatch,
  importImage,
  importTexts,
  parseTextImport,
  processBatchWithPrivateBank,
  regenerateBatchPost,
  refreshFromSource,
  rejectBatchPost,
  scheduleBatch,
  updateBatchPost,
} from '../packages/social-engine/src/batch.mjs';
import {
  approvePost,
  calendarItems,
  createDraft,
  createIdea,
  officialStudioAssets,
  publishDue,
  rejectPost,
  schedulePost,
  submitForReview,
  syncSimulatedBatches,
} from '../packages/social-engine/src/engine.mjs';
import { inventoryWebsiteContent, syncContentLibrary } from '../packages/social-engine/src/content-library.mjs';
import { unifiedConfigured, validateUnifiedInstagram } from '../packages/social-engine/src/instagram-unified.mjs';
import { publicInstagramStatus } from '../packages/social-engine/src/instagram.mjs';
import { campingReviewPosts } from '../packages/social-engine/src/camping-v27.mjs';
import { loadImageBank } from '../packages/social-engine/src/image-bank.mjs';
import { ensureStudioStore, readState, updateState } from '../packages/social-engine/src/store.mjs';
import { studioActor, studioAuthorized } from '../src/lib/social-studio-auth.mjs';

async function hydratePostPhoto(state: any, postId: string, replacementId?: string) {
  const post = state.posts.find((row: any) => row.id === postId);
  const photo = state.media.find((row: any) => row.id === (replacementId || post?.sourcePhotoId));
  if (photo) await hydratePrivateBankPhoto(photo);
}

function noStore(res: any) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function parseMultipart(buffer: Buffer, contentType: string) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!match) throw new Error('Upload mist een boundary.');
  const boundary = match[1] || match[2];
  const parts = buffer.toString('binary').split(`--${boundary}`);
  const fields: Record<string, string> = {};
  const files: Array<{ filename: string; mime: string; buffer: Buffer }> = [];
  for (const part of parts) {
    if (!part.includes('Content-Disposition')) continue;
    const [rawHead, ...rest] = part.split('\r\n\r\n');
    const body = rest.join('\r\n\r\n').replace(/\r\n$/, '');
    const name = /name="([^"]+)"/.exec(rawHead)?.[1];
    const filename = /filename="([^"]+)"/.exec(rawHead)?.[1];
    const mime = /Content-Type:\s*([^\r\n]+)/i.exec(rawHead)?.[1] || 'application/octet-stream';
    if (!name) continue;
    if (filename) files.push({ filename, mime, buffer: Buffer.from(body, 'binary') });
    else fields[name] = Buffer.from(body, 'binary').toString('utf8');
  }
  return { fields, files };
}

export default async function handler(req: any, res: any) {
  noStore(res);
  const actor = studioActor(req);
  if (!actor) return res.status(401).json({ error: 'Studio is niet beschikbaar.' });
  try {
    if (req.method === 'GET') {
      // Read-only dashboard requests must not take the mutation lock or round-trip all media.
      await ensureStudioStore({stateOnly:true});
      const state = readState();
      syncSimulatedBatches(state);
      const instagram = unifiedConfigured() ? { ...await validateUnifiedInstagram(), livePublish: dashboardInfrastructureEnabled() && remoteStoreEnabled() && machineSettings(await createPublishDb().get(SETTINGS_ID)).mode!=='off' } : publicInstagramStatus();
      let campingPosts = [];
      try {
        campingPosts = campingReviewPosts(loadImageBank());
      } catch {
        campingPosts = [];
      }
      let websiteLibrary = state.contentLibrary || [];
      if (!websiteLibrary.length) {
        try {
          websiteLibrary = inventoryWebsiteContent();
        } catch {
          websiteLibrary = [];
        }
      }
      return res.status(200).json({
        brandId: state.brandId,
        livePublish: instagram.livePublish,
        instagram,
        assets: officialStudioAssets(),
        ideas: state.ideas,
        posts: state.posts,
        calendar: calendarItems(state),
        publishLog: state.publishLog,
        batches: state.batches,
        media: state.media.map(({ originalPath, ...row }) => row),
        texts: state.texts,
        approvalLog: state.approvalLog,
        costLog: state.costLog,
        campingPosts,
        contentLibrary: websiteLibrary.map((item) => ({
          sourceId: item.sourceId,
          url: item.url,
          file: item.file,
          language: item.language,
          title: item.title,
          topic: item.topic,
          contentHash: item.contentHash,
          verificationStatus: item.verificationStatus,
        })),
        sourceUsage: state.sourceUsage || [],
        contentSyncedAt: state.contentSyncedAt || null,
      });
    }
    if (req.method !== 'POST') return res.status(405).end();
    const contentType = String(req.headers['content-type'] || '');
    if (contentType.includes('multipart/form-data')) {
      const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.rawBody || []);
      const { fields, files } = parseMultipart(raw, contentType);
      if (fields.rightsConfirmed !== '1' && fields.rightsConfirmed !== 'true') {
        return res.status(400).json({ error: 'Bevestig eerst de fotorechten.' });
      }
      if (files.length > 25) return res.status(400).json({ error: 'Maximaal 25 foto’s per upload.' });
      const imported = await updateState((state) => files.map((file) => importImage(state, fields.batchId, {
        ...file,
        rightsConfirmed: true,
        tags: fields.tags ? fields.tags.split(',').map((tag) => tag.trim()).filter(Boolean) : [],
        audience: fields.audience || 'general',
      }, actor)));
      return res.status(200).json({ imported });
    }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const action = body.action;
    if (body.actor && body.actor !== actor) return res.status(403).json({ error: 'Actor komt niet overeen met de eigenaarssessie.' });
    if (action === 'create_idea') return res.status(200).json(await updateState((state) => createIdea(state, body, actor)));
    if (action === 'create_draft') return res.status(200).json(await updateState((state) => createDraft(state, body, actor)));
    if (action === 'submit') return res.status(200).json(await updateState((state) => submitForReview(state, body.id, actor)));
    if (action === 'approve') return res.status(200).json(await updateState((state) => approvePost(state, body.id, actor, body.comment)));
    if (action === 'reject') return res.status(200).json(await updateState((state) => rejectPost(state, body.id, actor, body.comment)));
    if (action === 'schedule') return res.status(200).json(await updateState((state) => schedulePost(state, body.id, body.scheduledAt, actor), undefined, {stateOnly:true}));
    if (action === 'publish_due') {
      if(process.env.SOCIAL_LIVE_PUBLISH==='1'||(remoteStoreEnabled()&&machineSettings(await createPublishDb().get(SETTINGS_ID)).mode!=='off'))return res.status(409).json({error:'Pauzeer de machine voordat je simuleert.'});
      return res.status(200).json({ results: await updateState((state) => publishDue(state, new Date(), actor)) });
    }
    const settings=async()=>machineSettings(remoteStoreEnabled()?await createPublishDb().get(SETTINGS_ID):null);
    if(action==='create_control_batch'){
      const config=await settings();
      return res.status(200).json(await updateState(state=>createBatch(state,proposedBatch(config),actor)));
    }
    if (action === 'create_batch') { const config=await settings(); return res.status(200).json(await updateState((state) => createBatch(state, {...body,formatMix:config.formatMix}, actor))); }
    if (action === 'import_texts') {
      return res.status(200).json(await updateState((state) => importTexts(state, body.batchId, parseTextImport(body.raw, body.format || 'paste'), actor)));
    }
    if (action === 'process_batch') return res.status(200).json(await updateState((state) => processBatchWithPrivateBank(state, body.batchId, actor, hydratePrivateBankPhoto)));
    if (action === 'approve_batch') return res.status(200).json(await updateState((state) => approveBatchPosts(state, body.batchId, body.postIds, actor), undefined, {persistStateOnly:true}));
    if (action === 'schedule_batch') { const config=await settings(); return res.status(200).json(await updateState((state) => scheduleBatch(state, body.batchId, actor,config), undefined, {stateOnly:true})); }
    if (action === 'update_batch_post') return res.status(200).json(await updateState(async (state) => { await hydratePostPhoto(state, body.id, body.sourcePhotoId); return updateBatchPost(state, body.id, body, actor); }));
    if (action === 'reject_batch_post') return res.status(200).json(await updateState((state) => rejectBatchPost(state, body.id, actor), undefined, {stateOnly:true}));
    if (action === 'regenerate_batch_post') return res.status(200).json(await updateState(async (state) => { await hydratePostPhoto(state, body.id); return regenerateBatchPost(state, body.id, actor); }));
    if (action === 'approve_batch_post') {
      const remote = remoteStoreEnabled();
      return res.status(200).json(await updateState(async (state) => {
        const post = state.posts.find(row => row.id === body.id);
        const instagram = post?.platforms?.length === 1 && post.platforms[0] === 'instagram';
        const renders = new Map<string, Buffer>();
        if (remote && instagram && post.status === 'pending_review') {
          const paths = post.format === 'carousel' ? (post.slides || []).map(slide => slide.renderPath) : [post.renderPath];
          const db = createPublishDb();
          await Promise.all(paths.map(async path => {
            if (typeof path !== 'string') throw Error('Beeld ontbreekt. Genereer de post opnieuw.');
            renders.set(path, await db.getRender(basename(path)));
          }));
        }
        const approved = approveBatchPost(state, body.id, actor, body.acknowledgeWarnings === true,
          remote && instagram ? path => renders.get(path) : undefined);
        if (remote && instagram && !approved.instagramApproval) throw Error('De Instagram-goedkeuring kon niet worden vastgelegd. Controleer beeld, bron en fotorechten.');
        return approved;
      }, undefined, remote ? {stateOnly:true} : {}));
    }
    if (action === 'return_to_review') return res.status(200).json(await updateState(async state => {
      const post = state.posts.find(row => row.id === body.id);
      if (actor !== 'owner' || !post?.batchId || !['approved','scheduled'].includes(post.status) ||
        post.instagramPublication || (remoteStoreEnabled() && await createPublishDb().get('instagram-job:'+post.id))) {
        throw Error('Dit bericht kan niet opnieuw worden beoordeeld.');
      }
      post.status = 'pending_review';
      post.scheduledAt = null;
      post.approvedContentVersion = null;
      post.approvedRenderHash = null;
      post.instagramApproval = null;
      post.history.push({at:new Date().toISOString(),actor,action:'returned_to_review'});
      return post;
    }, undefined, {stateOnly:true}));
    if (action === 'sync_content') return res.status(200).json(await updateState((state) => syncContentLibrary(state, inventoryWebsiteContent())));
    if (action === 'refresh_from_source') return res.status(200).json(await updateState(async (state) => { await hydratePostPhoto(state, body.id); return refreshFromSource(state, body.id, actor); }));
    return res.status(400).json({ error: 'Onbekende actie.' });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Studiofout' });
  }
}
