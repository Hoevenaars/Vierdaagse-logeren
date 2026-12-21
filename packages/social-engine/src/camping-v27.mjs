/** Camping Content Engine V2.7. Concepts only. No publication. */

export const CAMPING_CATEGORIES = Object.freeze([
  'vierdaagsecampings',
  'boerencampings',
  'campers-caravans',
  'groepskamperen',
  'tijdelijke-terreinen',
  'buiten-nijmegen',
  'voorzieningen',
  'aanbieders-werven',
]);

export const WALKER_CTAS = Object.freeze({
  mogelijkheden: { label: 'Bekijk campingmogelijkheden', visual: 'Bekijk campings', url: 'https://www.vierdaagselogeren.nl/campings' },
  letten: { label: 'Ontdek waar je op moet letten', visual: 'Lees de tips', url: 'https://www.vierdaagselogeren.nl/campings' },
  vergelijken: { label: 'Vergelijk verblijfstypen', visual: 'Vergelijk verblijven', url: 'https://www.vierdaagselogeren.nl/vergelijk' },
  zoeken: { label: 'Start je zoektocht', visual: 'Start je zoektocht', url: 'https://www.vierdaagselogeren.nl/verblijf-zoeken' },
});

export const PROVIDER_CTAS = Object.freeze({
  aanmelden: { label: 'Meld je camping aan', visual: 'Meld je camping aan', url: 'https://www.vierdaagselogeren.nl/verblijf-aanbieden' },
  latenZien: { label: 'Laat jouw camping zien', visual: 'Meld je camping aan', url: 'https://www.vierdaagselogeren.nl/verblijf-aanbieden' },
  hoe: { label: 'Bekijk hoe aanmelden werkt', visual: 'Bekijk aanmelden', url: 'https://www.vierdaagselogeren.nl/verblijf-aanbieden' },
  bereik: { label: 'Bereik wandelaars via VierdaagseLogeren.nl', visual: 'Meld je camping aan', url: 'https://www.vierdaagselogeren.nl/verblijf-aanbieden' },
});

const SOURCE = {
  campings: 'https://www.vierdaagselogeren.nl/campings',
  zoeken: 'https://www.vierdaagselogeren.nl/verblijf-zoeken',
  aanbieden: 'https://www.vierdaagselogeren.nl/verblijf-aanbieden',
  groep: 'https://www.vierdaagselogeren.nl/groepsverblijf',
  vergelijk: 'https://www.vierdaagselogeren.nl/vergelijk',
};

export const CAMPING_POSTS_V27 = Object.freeze([
  { id: 'seek-vierdaagse', audience: 'seeker', category: 'vierdaagsecampings', imageId: 'ai-camping-01', variant: 'cinematic', headline: 'Nog geen slaapplek\nvoor de Vierdaagse?', caption: 'Kun je geen slaapplek vinden voor de Vierdaagse? Geef je nachten en wensen door. Kamperen kan met een tent, caravan, camper of ingerichte tent. Een aanvraag is geen reservering en geen garantie op een plek.', cta: WALKER_CTAS.zoeken, source: SOURCE.zoeken },
  { id: 'seek-farm', audience: 'seeker', category: 'boerencampings', imageId: 'ai-camping-02', variant: 'cinematic', headline: 'Een boerencamping\nbuiten de drukte.', caption: 'Een kleinschalige camping kan passen als je buiten het centrum wilt slapen. Controleer wel of de reis naar de start vroeg in de ochtend lukt.', cta: WALKER_CTAS.mogelijkheden, source: SOURCE.campings },
  { id: 'seek-camper', audience: 'seeker', category: 'campers-caravans', imageId: 'ai-camping-05', variant: 'cinematic', headline: 'Met de camper naar\nde Vierdaagse.', caption: 'Geef bij je zoektocht door dat je een camperplaats zoekt. Vraag daarna bij de aanbieder naar stroom, de lengte van de plaats en wat erbij zit.', cta: WALKER_CTAS.zoeken, source: SOURCE.campings },
  { id: 'seek-caravan', audience: 'seeker', category: 'campers-caravans', imageId: 'ai-camping-04', variant: 'cinematic', headline: 'Caravan of tent:\nkies eerst de plek.', caption: 'Een caravan met voortent vraagt een andere plaats dan een kleine trekkerstent. Zet in je aanvraag welk type kampeerplek je zoekt.', cta: WALKER_CTAS.vergelijken, source: SOURCE.vergelijk },
  { id: 'seek-group', audience: 'seeker', category: 'groepskamperen', imageId: 'ai-camping-07', variant: 'cinematic', headline: 'Samen kamperen\nmet je wandelgroep.', caption: 'Geef in één aanvraag het totale aantal personen door. Vraag na of de groep bij elkaar kan staan en of iedereen dezelfde nachten blijft.', cta: WALKER_CTAS.zoeken, source: SOURCE.groep },
  { id: 'seek-outside', audience: 'seeker', category: 'buiten-nijmegen', imageId: 'ai-camping-09', variant: 'editorial', headline: 'Kamperen buiten\nNijmegen kan ook.', caption: 'Een camping buiten het centrum kan passen als de reis naar de Wedren haalbaar blijft. Kijk naar de route, niet alleen naar de plaatsnaam.', cta: WALKER_CTAS.mogelijkheden, source: SOURCE.campings },
  { id: 'seek-facilities', audience: 'seeker', category: 'voorzieningen', imageId: 'ai-camping-10', variant: 'editorial', headline: 'Vraag naar sanitair,\nstroom en nachtrust.', caption: 'Controleer sanitair, stroom, parkeergelegenheid en nachtrust voordat je kiest. Voorzieningen verschillen per camping en zijn in de Vierdaagseweek soms sober.', cta: WALKER_CTAS.letten, source: SOURCE.campings },
  { id: 'seek-temporary', audience: 'seeker', category: 'tijdelijke-terreinen', imageId: 'ai-camping-08', variant: 'cinematic', headline: 'Tijdelijke terreinen\nhoren bij die week.', caption: 'Naast vaste campings zijn er tijdelijke Vierdaagse-terreinen. Vraag na wat er die week beschikbaar is. Een sfeerbeeld is geen bewijs van een bepaalde camping.', cta: WALKER_CTAS.letten, source: SOURCE.campings },
  { id: 'host-signup', audience: 'provider', category: 'aanbieders-werven', imageId: 'ai-camping-14', variant: 'cinematic', headline: 'Net begonnen en op zoek\nnaar wandelaars?', caption: 'Ben je net gestart met je camping en zoek je wandelaars voor de Vierdaagse? Meld je camping gratis aan. Wij controleren elke aanmelding eerst. Aanmelden is geen belofte van boekingen.', cta: PROVIDER_CTAS.aanmelden, source: SOURCE.aanbieden },
  { id: 'host-small', audience: 'provider', category: 'boerencampings', imageId: 'ai-camping-06', variant: 'cinematic', headline: 'Ook een kleine camping\nkan zich aanmelden.', caption: 'Een kleinschalige camping kan zich aanmelden met type, plaats en capaciteit. Aanmelden is gratis en geen belofte van boekingen.', cta: PROVIDER_CTAS.latenZien, source: SOURCE.aanbieden },
  { id: 'host-camper', audience: 'provider', category: 'campers-caravans', imageId: 'ai-camping-12', variant: 'cinematic', headline: 'Laat zien of je een\ncamperplaats aanbiedt.', caption: 'Noem of je een tentplek, caravanplaats of camperplaats aanbiedt. Wandelaars zoeken op nachten en het soort verblijf.', cta: PROVIDER_CTAS.latenZien, source: SOURCE.campings },
  { id: 'host-group', audience: 'provider', category: 'groepskamperen', imageId: 'ai-camping-03', variant: 'cinematic', headline: 'Kun je een wandelgroep\nbij elkaar zetten?', caption: 'Noem hoeveel personen je kunt ontvangen en welke nachten. Jij bepaalt zelf of een aanvraag interessant is.', cta: PROVIDER_CTAS.bereik, source: SOURCE.aanbieden },
  { id: 'host-how', audience: 'provider', category: 'aanbieders-werven', imageId: 'ai-camping-06', variant: 'editorial', headline: 'Zo werkt aanmelden\nvoor een camping.', caption: 'Je meldt je camping aan met een paar basisgegevens. Daarna kijken wij welke zoekaanvragen bij type, plaats en capaciteit kunnen passen.', cta: PROVIDER_CTAS.hoe, source: SOURCE.aanbieden },
  { id: 'host-needs', audience: 'provider', category: 'voorzieningen', imageId: 'ai-camping-10', variant: 'editorial', headline: 'Wandelaars vragen naar\nsanitair en de route.', caption: 'Wandelaars letten op reistijd naar de Wedren, sanitair, stroom, parkeren en nachtrust. Een duidelijke omschrijving helpt hen om te kiezen.', cta: PROVIDER_CTAS.latenZien, source: SOURCE.campings },
  { id: 'host-farm', audience: 'provider', category: 'boerencampings', imageId: 'ai-camping-02', variant: 'cinematic', headline: 'Bied je een boerencamping\nof minicamping aan?', caption: 'Noem dat het om een camping gaat, in welke plaats die ligt en hoeveel plaatsen je hebt. Contactgegevens delen we pas na afzonderlijke toestemming.', cta: PROVIDER_CTAS.aanmelden, source: SOURCE.aanbieden },
  { id: 'host-week', audience: 'provider', category: 'vierdaagsecampings', imageId: 'ai-camping-01', variant: 'cinematic', headline: 'Nieuwe camping,\nnog weinig bekend?', caption: 'Ook een camping die net open is kan zich aanmelden. Wandelaars zoeken tijdens de Vierdaagse een slaapplek. Jij bepaalt zelf welke aanvraag interessant is.', cta: PROVIDER_CTAS.bereik, source: SOURCE.aanbieden },
  { id: 'tip-check', audience: 'tip', category: 'voorzieningen', imageId: 'ai-camping-11', variant: 'editorial', headline: 'Waar let je op bij\neen Vierdaagsecamping?', caption: 'Kijk naar de reistijd naar de Wedren, ook vroeg in de ochtend. Vraag ook naar de totale prijs, toeslagen, minimumverblijf en annuleringsvoorwaarden.', cta: WALKER_CTAS.letten, source: SOURCE.campings },
  { id: 'tip-type', audience: 'tip', category: 'campers-caravans', imageId: 'ai-camping-04', variant: 'editorial', headline: 'Tent, caravan of camper:\nhet begint bij je plek.', caption: 'Kies eerst hoe je wilt kamperen. Daarna pas de ligging. Een tent, caravan en camper stellen andere eisen aan de plaats.', cta: WALKER_CTAS.vergelijken, source: SOURCE.campings },
  { id: 'tip-route', audience: 'tip', category: 'buiten-nijmegen', imageId: 'ai-camping-15', variant: 'editorial', headline: 'Reken de vroege route\nnaar de start mee.', caption: 'Controleer de verbinding vroeg in de ochtend, niet alleen de afstand overdag. Na de finish moet de terugweg ook haalbaar zijn.', cta: WALKER_CTAS.letten, source: SOURCE.campings },
  { id: 'tip-nights', audience: 'tip', category: 'vierdaagsecampings', imageId: 'ai-camping-08', variant: 'editorial', headline: 'Plan je campingnachten\nrond je aanmelding.', caption: 'Plan je aankomst voor je aanmeldmoment en je vertrek na de laatste wandeldag. Geef die nachten door als je je zoektocht start.', cta: WALKER_CTAS.zoeken, source: SOURCE.zoeken },
]);

const ARTIFICIAL = [/ontdek de magie/i, /jouw uitvalsbasis/i, /een goede nachtrust begint hier/i, /vind jouw verblijf rond nijmegen/i];

export function assessCampingPost(post, recent = []) {
  const errors = [];
  if (!CAMPING_CATEGORIES.includes(post.category)) errors.push('Onbekende campingcategorie.');
  if (!post.headline || !post.caption) errors.push('Headline of caption ontbreekt.');
  if (ARTIFICIAL.some((pattern) => pattern.test(`${post.headline} ${post.caption}`))) errors.push('Tekst is te algemeen.');
  if (recent.some((item) => item.id !== post.id && item.headline === post.headline)) errors.push('Headline is niet uniek.');
  if (recent.some((item) => item.id !== post.id && item.caption === post.caption)) errors.push('Caption is niet uniek.');
  if (!post.source?.startsWith('https://www.vierdaagselogeren.nl/')) errors.push('Bron ontbreekt.');
  if (!post.cta?.label || !post.cta?.url) errors.push('CTA ontbreekt.');
  if (/€\s?\d+|gegarandeerd|altijd plaats/i.test(post.caption)) errors.push('Caption bevat een onbewezen claim.');
  if (post.audience === 'provider' && /\b\d+\s+(boekingen|gasten|aanvragen)\b/i.test(post.caption)) errors.push('Aanbiederstekst belooft resultaat.');
  return { ok: errors.length === 0, errors };
}

function usableCampingImages(images) {
  return images.filter((image) => image.id.startsWith('ai-camping-') && image.rightsAudit?.status === 'verified' && image.usable === true && image.illustrativeOnly === true);
}

export function buildCampingBatch(images) {
  const pool = usableCampingImages(images);
  const reserved = new Set(CAMPING_POSTS_V27.map((post) => post.imageId).filter(Boolean));
  const used = new Set();
  const counts = new Map();
  let previousId = null;
  return CAMPING_POSTS_V27.map((post) => {
    const preferred = post.imageId ? pool.find((item) => item.id === post.imageId && item.id !== previousId) : null;
    const unused = pool.find((item) => !used.has(item.id) && !reserved.has(item.id) && item.id !== previousId)
      || pool.find((item) => !used.has(item.id) && item.id !== previousId);
    const reused = [...pool]
      .filter((item) => item.id !== previousId)
      .sort((a, b) => (counts.get(a.id) || 0) - (counts.get(b.id) || 0) || a.id.localeCompare(b.id))[0] || null;
    const image = preferred || unused || reused;
    const reusedImage = Boolean(image && used.has(image.id));
    if (image) {
      used.add(image.id);
      counts.set(image.id, (counts.get(image.id) || 0) + 1);
      previousId = image.id;
    }
    const quality = assessCampingPost(post, CAMPING_POSTS_V27);
    return {
      ...post,
      image: image || null,
      reused: reusedImage,
      rightsStatus: image ? 'verified' : 'geen_beeld',
      illustrative: Boolean(image),
      disclosure: image
        ? (reusedImage
          ? 'Illustratief AI-sfeerbeeld, hergebruikt omdat er geen ongebruikt beeld meer is. Geen foto van een aangesloten camping.'
          : 'Illustratief AI-sfeerbeeld, geen foto van een aangesloten camping.')
        : 'Geen geverifieerd beeld.',
      quality,
      publication: 'blocked',
      status: image && quality.ok ? 'concept' : 'needs_media',
    };
  });
}

export function campingReviewPosts(images) {
  return buildCampingBatch(images).map((post) => ({
    id: post.id,
    audience: post.audience,
    category: post.category,
    headline: post.headline,
    caption: post.caption,
    cta: post.cta,
    source: post.source,
    status: post.status,
    publication: post.publication,
    disclosure: post.disclosure,
    imageId: post.image?.id || null,
    imageAlt: post.image?.alt || '',
    imageUrl: post.image ? `/api/social-media?kind=bank&id=${encodeURIComponent(post.image.id)}` : null,
  }));
}
