/** Infer matching tags from an owner filename. Empty names get broad owner tags. */

const HINTS = Object.freeze([
  ['camping', /camping|tent|camper|caravan|glamping|kampeer/i],
  ['tent', /tent/i],
  ['camper', /camper|caravan/i],
  ['hotel', /hotel|b&b|bnb|pension/i],
  ['kamer', /kamer|bed|slaap|interieur|room/i],
  ['interieur', /interieur|kamer|bed/i],
  ['nijmegen', /nijmegen|wedren|waal/i],
  ['stad', /stad|skyline|centrum/i],
  ['skyline', /skyline/i],
  ['brug', /brug|waalbrug/i],
  ['bereikbaarheid', /brug|station|trein|bus|route/i],
  ['wandelen', /wandel|vierdaagse|loper/i],
  ['vierdaagse', /vierdaagse|4daagse/i],
  ['wandelaars', /wandel|loper/i],
  ['omgeving', /omgeving|dorp|lent|wijchen/i],
  ['accommodatie', /accommodatie|verblijf|overnacht/i],
  ['overnachten', /overnacht|slaap/i],
  ['gastvrijheid', /gast|ontbijt/i],
]);

export const OWNER_FALLBACK_TAGS = Object.freeze([
  'vierdaagse',
  'nijmegen',
  'overnachten',
  'accommodatie',
  'camping',
  'kamer',
  'wandelen',
  'hotel',
]);

export function inferPhotoTags(filename = '', extra = []) {
  const tags = new Set(
    [...extra, ...String(filename).toLowerCase().split(/[^a-z0-9à-ÿ]+/i)]
      .map((tag) => String(tag || '').trim().toLowerCase())
      .filter((tag) => tag.length > 2),
  );
  for (const [tag, pattern] of HINTS) {
    if (pattern.test(filename)) tags.add(tag);
  }
  if (![...tags].some((tag) => HINTS.some(([hint]) => hint === tag))) {
    for (const tag of OWNER_FALLBACK_TAGS) tags.add(tag);
  }
  return [...tags];
}
