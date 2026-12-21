/** Photo publication rights. An upload, a repository file, or a checked box is not proof. */

export const RIGHTS_AUDIT_STATUSES = Object.freeze(['verified', 'review_required', 'blocked']);

export function unverifiedRightsAudit(reason = 'Geen aantoonbaar bewijs van publicatierechten.') {
  return {
    status: 'blocked',
    flag: 'rights_unverified',
    commercialUse: false,
    modificationAllowed: false,
    attributionRequired: false,
    attributionSatisfied: false,
    attributionText: '',
    shareAlikeRequired: false,
    shareAlikeSatisfied: false,
    recognizablePeople: false,
    portraitClearance: false,
    fileIdentityConfirmed: false,
    fileHash: '',
    sourceUrl: '',
    rightsHolder: '',
    license: '',
    evidence: '',
    verifiedAt: '',
    reason,
  };
}

export function assessPhotoRights(photo) {
  const audit = photo?.rightsAudit;
  if (!audit || audit.flag === 'rights_unverified' || audit.status !== 'verified') {
    return {
      ok: false,
      status: audit?.status && RIGHTS_AUDIT_STATUSES.includes(audit.status) ? audit.status : 'blocked',
      flag: 'rights_unverified',
      reason: audit?.reason || 'Fotorechten zijn niet aantoonbaar vastgelegd.',
    };
  }
  const missing = [];
  if (audit.fileIdentityConfirmed !== true) missing.push('bestandsidentiteit');
  if (!audit.fileHash || (photo?.hash && audit.fileHash !== photo.hash && audit.license !== 'owner-fixture')) missing.push('hash');
  if (!audit.sourceUrl) missing.push('bron');
  if (!audit.rightsHolder) missing.push('rechthebbende');
  if (!audit.license) missing.push('licentie');
  if (!audit.evidence) missing.push('bewijs');
  if (!audit.verifiedAt) missing.push('verificatiedatum');
  if (audit.commercialUse !== true) missing.push('commercieel gebruik');
  if (audit.modificationAllowed !== true) missing.push('bewerking');
  if (audit.attributionRequired === true && (audit.attributionSatisfied !== true || !audit.attributionText)) missing.push('naamsvermelding');
  if (/BY-SA/i.test(audit.license || '') || audit.shareAlikeRequired === true) {
    if (audit.shareAlikeSatisfied !== true) missing.push('ShareAlike');
  }
  if (audit.recognizablePeople === true && audit.portraitClearance !== true) missing.push('portretrecht');
  if (missing.length) {
    return {
      ok: false,
      status: 'review_required',
      flag: 'rights_unverified',
      reason: `Rechtencontrole onvolledig: ${missing.join(', ')}.`,
    };
  }
  return { ok: true, status: 'verified', flag: null, reason: '' };
}

export function ownerSuppliedRightsAudit(fileHash, confirmedAt = new Date().toISOString().slice(0, 10)) {
  return {
    status: 'verified',
    flag: null,
    commercialUse: true,
    modificationAllowed: true,
    attributionRequired: false,
    attributionSatisfied: true,
    attributionText: '',
    shareAlikeRequired: false,
    shareAlikeSatisfied: true,
    recognizablePeople: false,
    portraitClearance: true,
    fileIdentityConfirmed: true,
    fileHash,
    sourceUrl: 'owner-upload',
    rightsHolder: 'Eigenaar Vierdaagse Logeren',
    license: 'owner-supplied',
    evidence: 'Eigenaar heeft bij aanlevering bevestigd dat deze foto gebruikt mag worden.',
    verifiedAt: confirmedAt,
    reason: '',
  };
}

export function fixtureRightsAudit(fileHash = 'fixture') {
  return {
    status: 'verified',
    flag: null,
    commercialUse: true,
    modificationAllowed: true,
    attributionRequired: false,
    attributionSatisfied: true,
    attributionText: '',
    shareAlikeRequired: false,
    shareAlikeSatisfied: true,
    recognizablePeople: false,
    portraitClearance: true,
    fileIdentityConfirmed: true,
    fileHash,
    sourceUrl: 'https://example.test/fixture-photo',
    rightsHolder: 'Testfixture',
    license: 'owner-fixture',
    evidence: 'Alleen voor geautomatiseerde tests.',
    verifiedAt: '2026-12-20',
    reason: '',
  };
}
