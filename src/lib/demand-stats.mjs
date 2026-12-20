export const ACTIVE_STATUSES = new Set(['new', 'reviewed']);
export const MIN_PUBLIC_GROUPS = 5;
export const MIN_PUBLIC_BUCKET = 3;
export const STATS_CACHE_SECONDS = 300;

const TEST_MARKERS = /(?:^|[^a-z])(test|testing|voorbeeld|example\.com|example\.org|localhost)(?:[^a-z]|$)/i;

export function isLikelyTestSignup(row) {
  const haystack = [row?.name, row?.email, row?.town, row?.message].filter(Boolean).join(' ');
  return TEST_MARKERS.test(haystack) || String(row?.town || '').trim().toLowerCase() === 'test';
}

export function isActiveSearch(row, now = Date.now()) {
  if (!row || row.kind !== 'walker') return false;
  if (!ACTIVE_STATUSES.has(row.status || 'new')) return false;
  if (isLikelyTestSignup(row)) return false;
  const created = Date.parse(row.created_at || row.consented_at || '');
  if (!Number.isFinite(created)) return false;
  const ageDays = (now - created) / 86400000;
  return ageDays <= 400;
}

export function uniqueActiveWalkers(rows, now = Date.now()) {
  const seen = new Set();
  const unique = [];
  for (const row of rows || []) {
    if (!isActiveSearch(row, now)) continue;
    const key = String(row.email || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(row);
  }
  return unique;
}

function countBy(rows, keyFn) {
  const map = new Map();
  for (const row of rows) {
    const key = keyFn(row);
    if (!key) continue;
    const current = map.get(key) || { key, groups: 0, beds: 0 };
    current.groups += 1;
    current.beds += Number.isInteger(row.party_size) ? row.party_size : 0;
    map.set(key, current);
  }
  return [...map.values()].sort((a, b) => b.groups - a.groups || b.beds - a.beds);
}

export function publicDemandStats(rows, now = Date.now()) {
  const active = uniqueActiveWalkers(rows, now);
  const groups = active.length;
  const beds = active.reduce((sum, row) => sum + (Number.isInteger(row.party_size) ? row.party_size : 0), 0);
  if (groups < MIN_PUBLIC_GROUPS) {
    return {
      available: false,
      groups: null,
      beds: null,
      types: [],
      regions: [],
      fallback: true,
    };
  }
  const types = countBy(active, row => row.accommodation_type || 'other')
    .filter(item => item.groups >= MIN_PUBLIC_BUCKET)
    .map(({ key, groups: typeGroups, beds: typeBeds }) => ({ type: key, groups: typeGroups, beds: typeBeds }));
  const regions = countBy(active, row => {
    const town = String(row.town || '').trim();
    return town ? town : null;
  })
    .filter(item => item.groups >= MIN_PUBLIC_BUCKET)
    .map(({ key, groups: regionGroups }) => ({ region: key, groups: regionGroups }));
  return {
    available: true,
    groups,
    beds,
    types,
    regions,
    fallback: false,
  };
}

export function formatDemandSentence(stats, locale = 'nl') {
  if (!stats?.available) return null;
  if (locale === 'en') {
    return `Right now ${stats.groups} groups are looking for ${stats.beds} sleeping places in total.`;
  }
  if (locale === 'de') {
    return `Derzeit suchen ${stats.groups} Gruppen insgesamt ${stats.beds} Schlafplätze.`;
  }
  return `Op dit moment zoeken ${stats.groups} groepen in totaal ${stats.beds} slaapplaatsen.`;
}
