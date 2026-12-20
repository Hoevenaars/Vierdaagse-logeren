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
    recognizablePeople: false,
    portraitClearance: false,
    fileIdentityConfirmed: false,
    sourceUrl: '',
    rightsHolder: '',
    license: '',
    evidence: '',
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
  if (!audit.sourceUrl) missing.push('bron');
  if (!audit.rightsHolder) missing.push('rechthebbende');
  if (!audit.license) missing.push('licentie');
  if (!audit.evidence) missing.push('bewijs');
  if (audit.commercialUse !== true) missing.push('commercieel gebruik');
  if (audit.modificationAllowed !== true) missing.push('bewerking');
  if (audit.attributionRequired === true && audit.attributionSatisfied !== true) missing.push('naamsvermelding');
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

export function fixtureRightsAudit() {
  return {
    status: 'verified',
    flag: null,
    commercialUse: true,
    modificationAllowed: true,
    attributionRequired: false,
    attributionSatisfied: true,
    recognizablePeople: false,
    portraitClearance: true,
    fileIdentityConfirmed: true,
    sourceUrl: 'https://example.test/fixture-photo',
    rightsHolder: 'Testfixture',
    license: 'owner-fixture',
    evidence: 'Alleen voor geautomatiseerde tests.',
    reason: '',
  };
}
