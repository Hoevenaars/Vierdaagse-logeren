import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { assessPhotoRights } from './rights.mjs';
import { loadBrandConfig } from './brand-config.mjs';

export const AUTOMATIC_ACTOR = 'automatic-policy';
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const hashJson = value => digest(JSON.stringify(value));
const fail = message => { throw new Error(message); };
const safeFile = path => typeof path === 'string' && /^[a-zA-Z0-9._-]+\.png$/.test(basename(path)) && !basename(path).includes('..');

export function publicationSnapshot(state, post, readRender = readFileSync) {
  if (post.brandId !== loadBrandConfig().brandId || !post.batchId || !Number.isInteger(post.contentVersion)) fail('Alleen beoordeelde batchposts worden live gepubliceerd.');
  if (!Array.isArray(post.platforms) || post.platforms.length !== 1 || post.platforms[0] !== 'instagram') fail('Kies uitsluitend Instagram voor deze post.');
  if (!['photo','graphic','carousel'].includes(post.format)) fail('Onbekend publicatieformaat.');
  if (post.visualGate?.ok !== true || post.contentGate?.ok !== true || post.staleSource) fail('Kwaliteitscontrole of broncontrole is niet geldig.');
  if (typeof post.caption !== 'string' || !post.caption.trim() || post.caption.length > 2200) fail('Ongeldige Instagram-caption.');
  const ids = new Set([...(post.media || []), ...(post.sourcePhotoId ? [post.sourcePhotoId] : []), ...(post.slides || []).flatMap(s => [...(s.media || []), ...(s.sourcePhotoId ? [s.sourcePhotoId] : [])])]);
  if (post.format === 'photo' && !post.sourcePhotoId) fail('Fotobron ontbreekt.');
  // Reject unknown photo references, including on graphic/carousel formats.
  const rights = [...ids].sort().map(id => {
    const photo = state.media.find(row => row.id === id);
    if (!photo || !assessPhotoRights(photo).ok || !photo.hash || photo.rightsAudit?.license === 'owner-fixture') fail('Fotorechten niet geverifieerd.');
    if (photo.rightsAudit.attributionRequired && !post.caption.includes(photo.rightsAudit.attributionText)) fail('Naamsvermelding ontbreekt in caption.');
    return { id, hash: photo.hash, audit: hashJson(photo.rightsAudit) };
  });
  const slides = post.format === 'carousel' ? post.slides : [{renderPath: post.renderPath, visualGate: post.visualGate}];
  if (!Array.isArray(slides) || (post.format === 'carousel' ? slides.length < 2 || slides.length > 5 : slides.length !== 1)) fail('Ongeldige carrousel.');
  const renders = slides.map((slide, i) => {
    if (!safeFile(slide.renderPath) || slide.visualGate?.ok !== true || (post.format === 'carousel' && (slide.index !== i || slide.reviewStatus !== 'approved'))) fail('Render of slide niet goedgekeurd.');
    const bytes = readRender(slide.renderPath);
    if (!Buffer.isBuffer(bytes) || !bytes.length) fail('Render ontbreekt.');
    return { name: basename(slide.renderPath), hash: digest(bytes) };
  });
  if (renders[0].hash !== post.renderHash) fail('Render wijkt af van gecontroleerde versie.');
  return {version: post.contentVersion, format: post.format, caption: post.caption, platforms: post.platforms, sources: post.sources || [], warnings: post.warnings || [], renders, rights};
}

export function recordPublicationSnapshot(state, post, actor, readRender = readFileSync) {
  post.instagramApproval = null;
  if (actor !== 'owner' || !post.platforms?.includes('instagram')) return;
  try {
    const snapshot = publicationSnapshot(state, post, readRender);
    post.instagramApproval = { hash: hashJson(snapshot), at: new Date().toISOString(), actor, version: post.contentVersion };
  } catch {
    // Preserve the existing review/simulation workflow. A missing snapshot
    // always blocks the separate live worker.
  }
}

export function createAutomaticApproval(state, post, readRender, currentSources, now) {
  const snapshot = publicationSnapshot(state, post, readRender);
  assertCurrentSources(snapshot, currentSources);
  return {hash:hashJson(snapshot),at:now.toISOString(),actor:AUTOMATIC_ACTOR,version:post.contentVersion};
}

function assertCurrentSources(snapshot, currentSources) {
  if (currentSources) for (const source of snapshot.sources.filter(s => s.type === 'website')) {
    if (!source.contentHash || currentSources.get(source.sourceId) !== source.contentHash) fail('Websitebron is gewijzigd of ontbreekt.');
  }
}
export function assertPublicationApproval(state, post, readRender, currentSources, {allowAutomatic=false}={}) {
  if (post.status !== 'scheduled' || post.approvedContentVersion !== post.contentVersion || post.approvedRenderHash !== post.renderHash) fail('Goedkeuring of planning ontbreekt.');
  const actor = post.instagramApproval?.actor;
  if ((actor !== 'owner' && !(allowAutomatic && actor === AUTOMATIC_ACTOR)) || post.instagramApproval.version !== post.contentVersion || !state.approvalLog?.some(a => a.user === actor && a.action === 'approved' && a.postId === post.id && a.contentVersion === post.contentVersion)) fail('Nieuwe geldige goedkeuring vereist.');
  if (!post.history?.some(h => h.actor === actor && h.action === 'scheduled' && h.scheduledAt === post.scheduledAt)) fail('Geldige planning ontbreekt.');
  const snapshot = publicationSnapshot(state, post, readRender);
  if (hashJson(snapshot) !== post.instagramApproval.hash) fail('Goedgekeurde inhoud, beeld of rechten gewijzigd.');
  assertCurrentSources(snapshot, currentSources);
  return snapshot;
}
