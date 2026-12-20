/** Content-first topics for Social Content Intelligence V2.3.
 *  A photo never chooses the topic. Each topic names its pillar, goal, sources and photo tags.
 */

export const WALKER_PILLARS = Object.freeze([
  'stay-search',
  'stay-types',
  'preparation',
  'nijmegen',
  'access',
  'choosing',
  'faq',
  'experience',
]);

export const PROVIDER_PILLARS = Object.freeze([
  'why-offer',
  'how-signup',
  'walker-needs',
  'presentation',
  'hospitality',
  'event-prep',
  'host-types',
  'provider-practical',
]);

export const TOPICS = Object.freeze([
  { id: 'search-nights', audience: 'walker', pillar: 'stay-search', goal: 'commercial', variant: 'cinematic', sources: ['overnachten', 'home'], keywords: ['nacht', 'start', 'overnacht'], photoTags: ['kamer', 'hotel', 'overnachten', 'accommodatie'], headline: 'Begin bij je nachten\nen je starttijd.', opening: 'Kies eerst welke nachten je nodig hebt.', cta: 'Zoek een slaapplek', captionCta: 'Zoek een slaapplek op VierdaagseLogeren.nl.' },
  { id: 'type-camping', audience: 'walker', pillar: 'stay-types', goal: 'inspire', variant: 'cinematic', sources: ['camping'], keywords: ['camping', 'tent', 'camper'], photoTags: ['camping'], headline: 'Kamperen vraagt\nom andere keuzes.', opening: 'Een camping past bij een eigen tent, caravan of camper.', cta: 'Bekijk campings', captionCta: 'Bekijk campings op VierdaagseLogeren.nl.' },
  { id: 'type-hotel', audience: 'walker', pillar: 'stay-types', goal: 'inspire', variant: 'cinematic', sources: ['hotel'], keywords: ['hotel', 'ontbijt', 'bed'], photoTags: ['hotel', 'accommodatie'], headline: 'Een hotel geeft\neen eigen ritme.', opening: 'Een hotel of B&B past als je een eigen bed en douche wilt.', cta: 'Bekijk hotels', captionCta: 'Bekijk hotels en B&B’s op VierdaagseLogeren.nl.' },
  { id: 'prep-booking', audience: 'walker', pillar: 'preparation', goal: 'inform', variant: 'editorial', sources: ['gids-wanneer-boeken', 'wanneer', 'faq'], keywords: ['nacht', 'voorwaarden', 'boek'], photoTags: ['overnachten', 'hotel', 'accommodatie'], headline: 'Weet eerst welke\nnachten je nodig hebt.', opening: 'Begin met zoeken zodra je nachten en wensen duidelijk zijn.', cta: 'Lees de voorbereiding', captionCta: 'Lees de boekingsgids op VierdaagseLogeren.nl.' },
  { id: 'prep-restore', audience: 'walker', pillar: 'preparation', goal: 'inform', variant: 'editorial', sources: ['blarenzorg', 'overnachten'], keywords: ['herstel', 'nacht', 'rust'], photoTags: ['wandelen', 'vierdaagse'], headline: 'Denk ook aan\nherstel na de dag.', opening: 'Een bruikbare slaapplek helpt je de volgende dag opnieuw te starten.', cta: 'Lees hersteltips', captionCta: 'Lees praktische tips op VierdaagseLogeren.nl.' },
  { id: 'city-centre', audience: 'walker', pillar: 'nijmegen', goal: 'inform', variant: 'editorial', sources: ['gebied-nijmegen-centrum', 'nijmegen', 'hotel'], keywords: ['centrum', 'nijmegen', 'wedren'], photoTags: ['nijmegen', 'stad', 'skyline'], headline: 'Kijk verder\ndan het centrum.', opening: 'Nijmegen en de omgeving vragen allebei om een bereikbare slaapplek.', cta: 'Bekijk Nijmegen', captionCta: 'Bekijk Nijmegen op VierdaagseLogeren.nl.' },
  { id: 'city-region', audience: 'walker', pillar: 'nijmegen', goal: 'inform', variant: 'editorial', sources: ['gebied-wijchen', 'gebied-lent', 'gebied-'], keywords: ['km', 'nijmegen', 'trein', 'plaats'], photoTags: ['nijmegen', 'omgeving', 'skyline'], headline: 'Een dorp in de buurt\nvraagt om vervoer.', opening: 'Een plaats buiten het centrum kan passen als de reis naar de start haalbaar blijft.', cta: 'Bekijk de omgeving', captionCta: 'Bekijk plaatsen rond Nijmegen op VierdaagseLogeren.nl.' },
  { id: 'access-start', audience: 'walker', pillar: 'access', goal: 'inform', variant: 'editorial', sources: ['bereikbaarheid', 'hotel'], keywords: ['start', 'vervoer', 'bereik', 'station'], photoTags: ['brug', 'bereikbaarheid', 'nijmegen'], headline: 'Plan hoe je\nde start bereikt.', opening: 'Reken de route van je slaapplek naar de start mee.', cta: 'Plan je route', captionCta: 'Lees over bereikbaarheid op VierdaagseLogeren.nl.' },
  { id: 'choose-type', audience: 'walker', pillar: 'choosing', goal: 'inform', variant: 'editorial', sources: ['overnachten', 'home'], keywords: ['verblijf', 'camping', 'hotel', 'vergelijk'], photoTags: ['accommodatie', 'hotel', 'kamer', 'camping'], headline: 'Vergelijk eerst\nhet type verblijf.', opening: 'Kies eerst het type accommodatie en daarna de ligging.', cta: 'Vergelijk verblijven', captionCta: 'Vergelijk verblijven op VierdaagseLogeren.nl.' },
  { id: 'faq-terms', audience: 'walker', pillar: 'faq', goal: 'inform', variant: 'editorial', sources: ['faq'], keywords: ['voorwaarden', 'boek', 'deelname'], photoTags: ['overnachten', 'hotel', 'accommodatie'], headline: 'Vraag voorwaarden\nals deelname onzeker is.', opening: 'Vraag naar boekingsvoorwaarden als je deelname nog niet vaststaat.', cta: 'Lees de vragen', captionCta: 'Lees de veelgestelde vragen op VierdaagseLogeren.nl.' },
  { id: 'walk-route', audience: 'walker', pillar: 'experience', goal: 'inspire', variant: 'cinematic', sources: ['overnachten', 'gebied-nijmegen-centrum'], keywords: ['wandel', 'start', 'route'], photoTags: ['wandelen', 'vierdaagse', 'wandelaars'], headline: 'De wandeldag begint\nbij je slaapplek.', opening: 'Waar je slaapt, bepaalt hoe je aan de wandeldag begint.', cta: 'Bekijk wandeltips', captionCta: 'Bekijk tips voor wandelaars op VierdaagseLogeren.nl.' },
  { id: 'walk-finish', audience: 'walker', pillar: 'experience', goal: 'inspire', variant: 'cinematic', sources: ['overnachten', 'blarenzorg'], keywords: ['finish', 'herstel', 'nacht', 'rust'], photoTags: ['vierdaagse', 'wandelen', 'nijmegen'], headline: 'Na de finish telt\neen rustige nacht.', opening: 'Na een wandeldag heb je een plek nodig om te herstellen.', cta: 'Vind rust na de route', captionCta: 'Zoek een verblijf op VierdaagseLogeren.nl.' },
  { id: 'type-private', audience: 'walker', pillar: 'stay-types', goal: 'inform', variant: 'editorial', sources: ['particuliere-verhuur', 'private', 'host'], keywords: ['kamer', 'particulier', 'gast'], photoTags: ['kamer', 'interieur', 'accommodatie'], headline: 'Particulier slapen\nvraagt om afspraken.', opening: 'Een kamer bij een particulier vraagt om duidelijke afspraken vooraf.', cta: 'Bekijk particulier verblijf', captionCta: 'Bekijk particulier verblijf op VierdaagseLogeren.nl.' },
  { id: 'faq-independent', audience: 'walker', pillar: 'faq', goal: 'inform', variant: 'editorial', sources: ['faq', 'over-ons'], keywords: ['onafhankelijk', 'officiële', 'vind'], photoTags: ['nijmegen', 'stad'], headline: 'Vierdaagse Logeren\nis geen organisatie.', opening: 'Vierdaagse Logeren helpt een slaapplek te vinden, los van de officiële organisatie.', cta: 'Lees wie wij zijn', captionCta: 'Lees meer op VierdaagseLogeren.nl.' },
  { id: 'provider-why', audience: 'provider', pillar: 'why-offer', goal: 'commercial', variant: 'cinematic', sources: ['over-ons', 'particuliere-verhuur'], keywords: ['aanbieder', 'loper', 'aanmeld'], photoTags: ['hotel', 'accommodatie', 'kamer'], headline: 'Wandelaars zoeken\neen plek bij jou.', opening: 'Vierdaagse Logeren brengt lopers en accommodatieaanbieders bij elkaar.', cta: 'Meld je accommodatie aan', captionCta: 'Meld je accommodatie aan op VierdaagseLogeren.nl.' },
  { id: 'provider-signup', audience: 'provider', pillar: 'how-signup', goal: 'inform', variant: 'editorial', sources: ['over-ons', 'particuliere-verhuur'], keywords: ['aanmeld', 'gratis', 'aanvraag'], photoTags: ['hotel', 'accommodatie', 'nijmegen'], headline: 'Aanmelden is\nde eerste stap.', opening: 'Aanbieders melden hun accommodatie aan, daarna wordt gekeken welke aanvraag past.', cta: 'Bekijk hoe aanmelden werkt', captionCta: 'Lees hoe aanmelden werkt op VierdaagseLogeren.nl.' },
  { id: 'provider-needs', audience: 'provider', pillar: 'walker-needs', goal: 'inform', variant: 'editorial', sources: ['overnachten', 'faq', 'hotel'], keywords: ['wandelaar', 'loper', 'start', 'nacht'], photoTags: ['wandelen', 'vierdaagse'], headline: 'Wandelaars letten\nop start en rust.', opening: 'Lopers zoeken een slaapplek van waaruit de start haalbaar blijft.', cta: 'Lees wat wandelaars zoeken', captionCta: 'Lees wat wandelaars zoeken op VierdaagseLogeren.nl.' },
  { id: 'provider-show', audience: 'provider', pillar: 'presentation', goal: 'inform', variant: 'editorial', sources: ['particuliere-verhuur', 'host', 'hotel'], keywords: ['kamer', 'bed', 'beschrijf', 'afspraak'], photoTags: ['kamer', 'interieur'], headline: 'Laat zien wat\nje echt aanbiedt.', opening: 'Een duidelijke omschrijving helpt een wandelaar om te kiezen.', cta: 'Verbeter je presentatie', captionCta: 'Lees presentatietips op VierdaagseLogeren.nl.' },
  { id: 'provider-host', audience: 'provider', pillar: 'hospitality', goal: 'inspire', variant: 'cinematic', sources: ['host', 'gastgezin', 'particuliere-verhuur'], keywords: ['gast', 'ontbijt', 'afspraak'], photoTags: ['kamer', 'interieur', 'gastvrijheid', 'camping'], headline: 'Gastvrijheid begint\nbij duidelijke afspraken.', opening: 'Spreek vooraf af wat bij het verblijf hoort.', cta: 'Lees tips voor gastheren', captionCta: 'Lees tips voor gastheren op VierdaagseLogeren.nl.' },
  { id: 'provider-ready', audience: 'provider', pillar: 'event-prep', goal: 'inform', variant: 'editorial', sources: ['particuliere-verhuur', 'over-ons', 'hotel'], keywords: ['vierdaagse', 'aanbied', 'gast'], photoTags: ['hotel', 'accommodatie', 'kamer'], headline: 'Bereid je aanbod\nop tijd voor.', opening: 'Zet vooraf op een rij wat je tijdens de Vierdaagse kunt aanbieden.', cta: 'Bereid je voor', captionCta: 'Bereid je aanbod voor via VierdaagseLogeren.nl.' },
  { id: 'provider-types', audience: 'provider', pillar: 'host-types', goal: 'inform', variant: 'editorial', sources: ['camping', 'hotel', 'particuliere-verhuur', 'private'], keywords: ['camping', 'hotel', 'particulier', 'kamer'], photoTags: ['hotel', 'camping', 'accommodatie'], headline: 'Elk type verhuur\nvraagt eigen info.', opening: 'Camping, hotel en particuliere verhuur vragen elk om andere praktische informatie.', cta: 'Bekijk verhuurvormen', captionCta: 'Bekijk verhuurvormen op VierdaagseLogeren.nl.' },
  { id: 'provider-facts', audience: 'provider', pillar: 'provider-practical', goal: 'inform', variant: 'editorial', sources: ['over-ons', 'particuliere-verhuur'], keywords: ['voorwaarden', 'aanbieder', 'rechtstreeks', 'betaling'], photoTags: ['kamer', 'interieur', 'hotel', 'accommodatie'], headline: 'Afspraken regel je\nrechtstreeks.', opening: 'Reservering en betaling lopen rechtstreeks tussen loper en aanbieder.', cta: 'Lees praktische info', captionCta: 'Lees praktische informatie op VierdaagseLogeren.nl.' },
  { id: 'provider-review', audience: 'provider', pillar: 'how-signup', goal: 'inform', variant: 'editorial', sources: ['over-ons'], keywords: ['beoordelen', 'aanbod', 'aanvraag'], photoTags: ['hotel', 'accommodatie'], headline: 'Aanbod wordt\neerst bekeken.', opening: 'Na aanmelding wordt bekeken welke aanvragen bij het aanbod passen.', cta: 'Lees de aanmeldstappen', captionCta: 'Lees de aanmeldstappen op VierdaagseLogeren.nl.' },
]);

export function topicsFor(audience) {
  return TOPICS.filter((topic) => topic.audience === audience);
}

export function topicById(id) {
  return TOPICS.find((topic) => topic.id === id) || null;
}
