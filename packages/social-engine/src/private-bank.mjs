/** A private reusable AI illustration pool. Source identity and post approval are separate. */
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { assessPhotoRights, ownerSuppliedRightsAudit } from './rights.mjs';
import { inferPhotoTags } from './photo-tags.mjs';

const HEX = /^[0-9a-f]{64}$/;
export function isPrivateBankObjectName(name) {
  return typeof name === 'string' && /^bank-[0-9a-f]{64}\.webp$/.test(name);
}
export function privateBankObjectName(photo) {
  if (!photo?.sourceProvenance?.privateBankStorage || !HEX.test(photo.hash || '')) return null;
  return 'bank-' + photo.hash + '.webp';
}
export function verifyPrivateBankBytes(photo, bytes) {
  if (!privateBankObjectName(photo) || !Buffer.isBuffer(bytes) ||
    bytes.length < 12 || bytes.length > 8 * 1024 * 1024 ||
    bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP' ||
    createHash('sha256').update(bytes).digest('hex') !== photo.hash) {
    throw new Error('Bestandsidentiteit van privébeeld ontbreekt of wijkt af.');
  }
  return bytes;
}
export function aiBankCandidate(photo) {
  const provenance = photo?.sourceProvenance;
  return provenance?.origin === 'AI-generated' && provenance.illustrative === true &&
    provenance.notRealListing === true && HEX.test(provenance.originalSha256 || '') &&
    Boolean(provenance.ownerRightsConfirmedAt) &&
    Number.isInteger(photo.width) && Number.isInteger(photo.height) &&
    Math.min(photo.width, photo.height) >= 1000 && photo.rightsConfirmed === true &&
    photo.rightsStatus === 'verified' && assessPhotoRights(photo).ok;
}
/** Reuse owned AI media across batches without duplicating an original or changing approval state. */
export function combinePrivateBankPhotos(batchPhotos, allPhotos, audience = null) {
  const ids = new Set(), hashes = new Set(), sources = new Set();
  const result = [];
  for (const photo of [...batchPhotos, ...allPhotos.filter(aiBankCandidate)]) {
    if (!photo?.id || ids.has(photo.id) || hashes.has(photo.hash)) continue;
    const candidate = aiBankCandidate(photo);
    if (candidate && audience && ![audience, 'general', 'mixed'].includes(photo.audience || 'general')) continue;
    const source = photo.sourceProvenance?.originalSha256;
    if (source && sources.has(source)) continue;
    ids.add(photo.id);
    if (photo.hash) hashes.add(photo.hash);
    if (source) sources.add(source);
    result.push(photo);
  }
  return result;
}
const CATEGORY_TAGS = Object.freeze({
  'bb':['accommodatie','overnachten','gastvrijheid','bb'],
  'hotel':['hotel','kamer','interieur','overnachten'],
  'particulier':['accommodatie','kamer','gastvrijheid','overnachten'],
  'groepsaccommodatie':['groepsverblijf','slaapzaal','accommodatie','overnachten'],
  'vakantiehuis':['accommodatie','vakantiehuis','overnachten','gastvrijheid'],
  'boerencamping':['camping','kamperen','boerencamping','campinghouder'],
  'natuurcamping':['camping','tent','natuur','kamperen'],
  'tijdelijke-camping':['camping','tent','terrein','kamperen'],
  'camper':['camping','camper','kamperen'],
  'caravan':['camping','caravan','kamperen'],
  'glamping':['camping','glamping','tent','overnachten'],
  'camping':['camping','tent','kamperen'],
  'gastvrijheid':['accommodatie','gastvrijheid','overnachten'],
  'groep':['wandelaars','groep','wandelen'],
  'regio':['omgeving','wandelen'],
  'bereikbaarheid':['bereikbaarheid','route','wandelen'],
  'training':['wandelen','wandelaars','voorbereiding'],
  'voorbereiding':['wandelen','wandelaars','voorbereiding'],
  'wandelvoorbereiding':['wandelen','wandelaars','voorbereiding'],
  'comfort':['kamer','overnachten','rust'],
  'herstel':['rust','herstel','wandelen'],
  'rust':['rust','herstel','overnachten'],
  'humor':['wandelen','wandelaars','humor'],
});
/** Build an immutable record for a separately authorized private import. The caller verifies actual image dimensions. */
export function buildPrivateBankMedia(meta, bytes, { ownerConfirmedAt, mediaRoot, actor = 'owner' } = {}) {
  if (actor !== 'owner' || !/^\d{4}-\d{2}-\d{2}$/.test(ownerConfirmedAt || '') ||
    !meta?.aiGenerated || meta.illustrativeOnly !== true || meta.notAListing !== true ||
    meta.publicationApproved !== false || !HEX.test(meta.sourceSha256 || '') ||
    !HEX.test(meta.sha256 || '') || !/^[0-9]{3}$/.test(meta.id || '') ||
    !/^VDL-[0-9]{3}-[a-z0-9-]+\.webp$/.test(meta.filename || '') ||
    !Number.isInteger(meta.width) || !Number.isInteger(meta.height) ||
    Math.min(meta.width, meta.height) < 1000 || !['walker','provider'].includes(meta.audience) ||
    typeof mediaRoot !== 'string' || !mediaRoot) throw new Error('Ongeldige bankmetadata of eigenaarbevestiging ontbreekt.');
  const sourceProvenance = {
    origin:'AI-generated', illustrative:true, notRealListing:true,
    originalSha256:meta.sourceSha256, originalFilename:meta.filename.replace(/\.webp$/, '.png'),
    ownerRightsConfirmedAt:ownerConfirmedAt, privateBankStorage:true, imageBankId:meta.id,
    lighting:String(meta.lighting || '').slice(0,40), syntheticPeople:meta.people === true
  };
  const rightsAudit = { ...ownerSuppliedRightsAudit(meta.sha256, ownerConfirmedAt),
    license:'owner-ai-illustration', sourceUrl:'owner-ai-bank:'+meta.sourceSha256,
    evidence:'Eigenaar bevestigde gebruiksrechten van eigen AI-sfeerbeelden; geen echte accommodatie of echte persoon. Publicatie vereist afzonderlijke goedkeuring.' };
  const photo = {
    id:'private-bank:'+meta.sourceSha256, batchId:null, filename:meta.filename, mime:'image/webp',
    hash:meta.sha256, width:meta.width, height:meta.height,
    orientation:meta.width > meta.height ? 'landscape' : 'portrait',
    uploadedAt:new Date().toISOString(), owner:actor, rightsConfirmed:true, rightsStatus:'verified', rightsAudit,
    focusX:0.5, focusY:0.48, categories:[String(meta.category || '').slice(0,60)].filter(Boolean),
    tags:inferPhotoTags(meta.filename, CATEGORY_TAGS[meta.category] || [String(meta.category || '')]),
    audience:meta.audience, useCount:0, sourceProvenance, publicationApproved:false
  };
  const name = privateBankObjectName(photo);
  photo.originalPath = join(mediaRoot, 'originals', name);
  verifyPrivateBankBytes(photo, bytes);
  return { photo, object:{id:'originals/'+name,kind:'originals',name,mime:'image/webp',payload:bytes.toString('base64')} };
}
