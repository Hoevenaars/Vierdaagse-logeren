/** Owner-supplied AI atmosphere images. Owner rights confirmation is not publication approval. */

export const OWNER_RIGHTS_CONFIRMATION = Object.freeze({
  confirmedAt: '2026-12-21',
  confirmedBy: 'owner',
  statement: 'Alle aangeleverde beelden zijn AI-gegenereerd en eigendom van de eigenaar.',
});

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { probeImage } from './image.mjs';
import { unverifiedRightsAudit } from './rights.mjs';

export const IMAGE_BANK_DIR = fileURLToPath(new URL('../image-bank/originals', import.meta.url));

export const IMAGE_BANK = Object.freeze([
  {
    id: 'ai-bb-gastvrijheid',
    file: '01_bb_en_gastvrijheid.webp',
    category: 'bb',
    audience: 'walker',
    tags: ['bb', 'gastvrijheid', 'overnachten'],
    alt: 'Sfeervolle entree van een fictieve B&B, AI-sfeerbeeld, geen echte accommodatie',
    recognizablePeople: false,
    depictsNijmegenView: false,
  },
  {
    id: 'ai-comfortabel-overnachten',
    file: '02_comfortabel_overnachten.webp',
    category: 'comfort',
    audience: 'walker',
    tags: ['kamer', 'bed', 'overnachten', 'comfort'],
    alt: 'Fictieve hotelkamer met uitzicht, AI-sfeerbeeld, geen echte accommodatie',
    recognizablePeople: false,
    depictsNijmegenView: true,
  },
  {
    id: 'ai-beleef-de-regio',
    file: '03_beleef_de_regio.webp',
    category: 'regio',
    audience: 'walker',
    tags: ['nijmegen', 'regio', 'brug', 'stad'],
    alt: 'Terras met uitzicht op een brug en stad, AI-sfeerbeeld, geen geverifieerd uitzicht',
    recognizablePeople: false,
    depictsNijmegenView: true,
  },
  {
    id: 'ai-vierdaagsecampings',
    file: '04_Vierdaagsecampings.webp',
    category: 'vierdaagsecamping',
    audience: 'walker',
    tags: ['camping', 'vierdaagse', 'groep', 'tent'],
    alt: 'Druk kampeerterrein met tenten en caravans, AI-sfeerbeeld, geen echte camping',
    recognizablePeople: true,
    depictsNijmegenView: true,
  },
  {
    id: 'ai-boerencampings',
    file: '05_Boerencampings.webp',
    category: 'boerencamping',
    audience: 'walker',
    tags: ['camping', 'boerencamping', 'camper', 'tent', 'landelijk'],
    alt: 'Kleinschalig kampeerterrein bij een boerderij, AI-sfeerbeeld, geen echte camping',
    recognizablePeople: false,
    depictsNijmegenView: false,
  },
  {
    id: 'ai-groepen-glamping',
    file: '06_Groepen_en_glamping.webp',
    category: 'groepen-glamping',
    audience: 'walker',
    tags: ['camping', 'groep', 'glamping', 'tent'],
    alt: 'Groep aan een tafel bij tenten, AI-sfeerbeeld, geen echte accommodatie',
    recognizablePeople: true,
    depictsNijmegenView: false,
  },
  { id: 'ai-camping-01', file: '01-vierdaagsecamping-samenkomst.webp', category: 'vierdaagsecamping', audience: 'walker', tags: ['camping', 'vierdaagse', 'groep'], alt: 'Sfeerbeeld van een fictieve camping met tenten en caravans, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: true, qualityHold: false },
  { id: 'ai-camping-02', file: '02-boerencamping-weide.webp', category: 'boerencamping', audience: 'walker', tags: ['camping', 'boerencamping', 'landelijk', 'camper'], alt: 'Sfeerbeeld van een fictieve boerencamping, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-03', file: '03-glamping-vrienden.webp', category: 'glamping', audience: 'walker', tags: ['camping', 'glamping', 'groep'], alt: 'Sfeerbeeld van fictieve glamping, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-04', file: '04-vierdaagsecamping-overdag.webp', category: 'vierdaagsecamping', audience: 'walker', tags: ['camping', 'vierdaagse', 'tent'], alt: 'Sfeerbeeld van een fictief kampeerterrein overdag, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-05', file: '05-camperplaats-groen.webp', category: 'camperplaats', audience: 'walker', tags: ['camping', 'camper'], alt: 'Sfeerbeeld van een fictieve camperplaats, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-06', file: '06-minicamping-boerderij.webp', category: 'boerencamping', audience: 'walker', tags: ['camping', 'boerencamping', 'landelijk'], alt: 'Sfeerbeeld van een fictieve kleinschalige camping, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-07', file: '07-groepskamperen-avond.webp', category: 'groepskamperen', audience: 'walker', tags: ['camping', 'groep', 'glamping'], alt: 'Sfeerbeeld van een fictieve groep bij tenten, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-08', file: '08-tijdelijk-kampeerterrein-ochtend.webp', category: 'tijdelijk', audience: 'walker', tags: ['camping', 'tijdelijk', 'tent'], alt: 'Sfeerbeeld van een fictief tentenkamp in de ochtend, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-09', file: '09-natuurcamping-bos.webp', category: 'natuurcamping', audience: 'walker', tags: ['camping', 'landelijk', 'tent'], alt: 'Sfeerbeeld van een fictieve tent in het bos, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-10', file: '10-safaritent-glamping.webp', category: 'glamping', audience: 'walker', tags: ['camping', 'glamping'], alt: 'Sfeerbeeld van een fictieve safaritent, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-11', file: '11-vierdaagse-aankomst.webp', category: 'vierdaagsecamping', audience: 'walker', tags: ['camping', 'vierdaagse', 'wandelen'], alt: 'Sfeerbeeld van fictieve wandelaars die een kampeerterrein oplopen, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-12', file: '12-camperplaats-zonsondergang.webp', category: 'camperplaats', audience: 'walker', tags: ['camping', 'camper'], alt: 'Sfeerbeeld van een fictieve camper bij zonsondergang, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-13', file: '13-groepsontbijt-camping.webp', category: 'groepskamperen', audience: 'walker', tags: ['camping', 'groep'], alt: 'Sfeerbeeld van een fictief groepsontbijt op een camping, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: true },
  { id: 'ai-camping-14', file: '14-boerencamping-koeien.webp', category: 'boerencamping', audience: 'walker', tags: ['camping', 'boerencamping', 'landelijk'], alt: 'Sfeerbeeld van een fictieve boerencamping bij een weide, AI-gegenereerd', recognizablePeople: false, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-15', file: '15-tijdelijk-kampeerterrein-avond.webp', category: 'tijdelijk', audience: 'walker', tags: ['camping', 'tijdelijk'], alt: 'Sfeerbeeld van een fictief kampeerterrein in de avond, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: false },
  { id: 'ai-camping-16', file: '16-camping-wandelaars-ontbijt.webp', category: 'vierdaagsecamping', audience: 'walker', tags: ['camping', 'groep'], alt: 'Sfeerbeeld van een fictief ontbijt op een camping, AI-gegenereerd', recognizablePeople: true, depictsNijmegenView: false, qualityHold: true },
]);

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export function assessBankImage(entry, probe) {
  const reasons = [];
  if (!probe?.width || !probe?.height) reasons.push('Afmetingen ontbreken.');
  if (probe && Math.min(probe.width, probe.height) < 1000) {
    reasons.push('Korte zijde is kleiner dan 1000 pixels en te klein voor een scherpe social uitsnede.');
  }
  if (entry.qualityHold) reasons.push('Uitsnede is te zacht voor een social post.');
  if (entry.recognizablePeople) {
    reasons.push('Beeld toont AI-gegenereerde personen. De eigenaar heeft bevestigd dat het geen echte personen zijn.');
  }
  reasons.push('AI-sfeerbeeld. Rechten zijn door de eigenaar bevestigd. Publicatie wacht nog op akkoord per post.');
  return {
    socialReady: Boolean(probe && Math.min(probe.width, probe.height) >= 1000 && !entry.qualityHold),
    publicationApproved: false,
    reasons,
  };
}

export function loadImageBank(dir = IMAGE_BANK_DIR) {
  const files = new Set(readdirSync(dir));
  const seen = new Map();
  return IMAGE_BANK.map((entry) => {
    if (!files.has(entry.file)) {
      return { ...entry, missing: true, usable: false, reasons: ['Bestand ontbreekt.'] };
    }
    const buffer = readFileSync(join(dir, entry.file));
    const hash = sha256(buffer);
    const duplicateOf = seen.get(hash) || null;
    if (!duplicateOf) seen.set(hash, entry.id);
    const probe = probeImage(join(dir, entry.file));
    const quality = assessBankImage(entry, probe);
    return {
      ...entry,
      hash,
      bytes: buffer.length,
      width: probe.width,
      height: probe.height,
      orientation: probe.width > probe.height ? 'landscape' : 'portrait',
      duplicateOf,
      path: join(dir, entry.file),
      aiGenerated: true,
      illustrativeOnly: true,
      notAListing: true,
      rightsAudit: {
        status: 'verified',
        flag: null,
        commercialUse: true,
        modificationAllowed: true,
        attributionRequired: false,
        attributionSatisfied: true,
        attributionText: '',
        shareAlikeRequired: false,
        shareAlikeSatisfied: true,
        recognizablePeople: entry.recognizablePeople,
        portraitClearance: true,
        fileIdentityConfirmed: true,
        fileHash: hash,
        sourceUrl: `owner-pack:${entry.file}`,
        rightsHolder: 'Eigenaar Vierdaagse Logeren',
        license: 'owner-ai-illustration',
        evidence: `${OWNER_RIGHTS_CONFIRMATION.statement} Bevestigd op ${OWNER_RIGHTS_CONFIRMATION.confirmedAt}. Geen echte accommodatie en geen echte personen.`,
        verifiedAt: OWNER_RIGHTS_CONFIRMATION.confirmedAt,
        reason: '',
      },
      ...quality,
      usable: quality.socialReady && !duplicateOf,
    };
  });
}

export function selectBankImage(images, { tags = [], audience = 'walker', usedIds = new Set(), previousId = null } = {}) {
  const ranked = images
    .filter((image) => image.usable && !image.duplicateOf)
    .filter((image) => !usedIds.has(image.id) && image.id !== previousId)
    .filter((image) => image.audience === audience || image.audience === 'general' || audience === 'provider')
    .map((image) => ({
      image,
      score: tags.filter((tag) => image.tags.includes(tag) || image.category === tag).length,
    }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.image.id.localeCompare(b.image.id));
  return ranked[0]?.image || null;
}
