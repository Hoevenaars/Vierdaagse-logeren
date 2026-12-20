export const DEFAULT_MATCH_WEIGHTS = {
  location: 0.30,
  availability: 0.30,
  capacity: 0.20,
  type: 0.15,
  other: 0.05,
};

const TYPE_ALIASES = {
  hotel: ['hotel'],
  bb: ['bb'],
  camping: ['camping', 'camper'],
  camper: ['camping', 'camper'],
  holiday_home: ['holiday_home', 'group'],
  group: ['group', 'holiday_home'],
  private: ['private'],
  other: ['other', 'hotel', 'bb', 'camping', 'camper', 'holiday_home', 'group', 'private'],
};

function normalizeTown(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function locationScore(walker, provider) {
  const wanted = normalizeTown(walker.town);
  const offered = normalizeTown(provider.town);
  if (!wanted || !offered) return 0.5;
  if (wanted === offered) return 1;
  if (wanted.includes(offered) || offered.includes(wanted)) return 0.8;
  return 0.25;
}

function typeScore(walker, provider) {
  const wanted = walker.accommodation_type || 'other';
  const offered = provider.accommodation_type || 'other';
  if (wanted === 'other' || offered === 'other') return 0.7;
  return (TYPE_ALIASES[wanted] || [wanted]).includes(offered) ? 1 : 0;
}

function capacityState(walker, provider) {
  const needed = Number.isInteger(walker.party_size) ? walker.party_size : null;
  const capacity = Number.isInteger(provider.party_size) ? provider.party_size : null;
  if (needed == null || capacity == null) return { score: 0.5, sufficient: null };
  return { score: capacity >= needed ? 1 : 0, sufficient: capacity >= needed };
}

function availabilityState(provider) {
  const status = provider.availability_status || provider.availability || 'unknown';
  if (status === 'available' || status === 'limited') return { score: 1, known: true, open: true };
  if (status === 'sold_out' || status === 'not_open_yet') return { score: 0, known: true, open: false };
  return { score: 0.4, known: false, open: null };
}

export function scoreMatch(walker, provider, weights = DEFAULT_MATCH_WEIGHTS) {
  const location = locationScore(walker, provider);
  const type = typeScore(walker, provider);
  const capacity = capacityState(walker, provider);
  const availability = availabilityState(provider);
  const other = 0.5;
  const score = (
    weights.location * location
    + weights.availability * availability.score
    + weights.capacity * capacity.score
    + weights.type * type
    + weights.other * other
  );
  const hardFail = capacity.sufficient === false || availability.open === false || type === 0;
  const confirmed = !hardFail && capacity.sufficient === true && availability.known && availability.open === true;
  return {
    score: Math.round(score * 1000) / 1000,
    kind: hardFail ? 'none' : confirmed ? 'confirmed' : 'potential',
    reasons: {
      location,
      availability: availability.score,
      capacity: capacity.score,
      type,
      other,
      availabilityKnown: availability.known,
      capacitySufficient: capacity.sufficient,
    },
  };
}

export function matchWalkersToProviders(walkers, providers, weights = DEFAULT_MATCH_WEIGHTS) {
  const matches = [];
  for (const walker of walkers || []) {
    for (const provider of providers || []) {
      const result = scoreMatch(walker, provider, weights);
      if (result.kind === 'none') continue;
      matches.push({
        walkerId: walker.id,
        providerId: provider.id,
        ...result,
      });
    }
  }
  return matches.sort((a, b) => b.score - a.score);
}
