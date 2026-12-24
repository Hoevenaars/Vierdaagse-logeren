/** V2.6 formats. Inspiration uses photography. Explanation uses a carousel. Practical tips use a graphic post. */

export const FORMATS = Object.freeze({
  photo: 'photo',
  carousel: 'carousel',
  graphic: 'graphic',
});

export const TOPIC_FORMAT = Object.freeze({
  'type-camping': 'photo',
  'type-hotel': 'photo',
  'walk-route': 'photo',
  'walk-finish': 'photo',
  'city-centre': 'photo',
  'provider-why': 'photo',
  'provider-host': 'photo',
  'search-nights': 'carousel',
  'choose-type': 'carousel',
  'access-start': 'carousel',
  'provider-signup': 'carousel',
  'provider-review': 'carousel',
  'provider-types': 'carousel',
  'provider-needs': 'carousel',
  'prep-booking': 'graphic',
  'prep-restore': 'graphic',
  'faq-terms': 'graphic',
  'faq-independent': 'graphic',
  'city-region': 'graphic',
  'type-private': 'graphic',
  'provider-show': 'graphic',
  'provider-ready': 'graphic',
  'provider-facts': 'graphic',
  'camping-checklist': 'carousel',
  'group-planning': 'carousel',
  'international-trip': 'carousel',
  'provider-clear-arrival': 'carousel',
});

export const CAROUSELS = Object.freeze({
  'search-nights': [
    { headline: 'Kies eerst je nachten', body: 'Kies eerst welke nachten je nodig hebt.', source: 'https://www.vierdaagselogeren.nl/gids/wanneer-boeken' },
    { headline: 'Aanmelden telt mee', body: 'Burgerdeelnemers melden zich op 18 of 19 juli bij de Wedren.', source: 'https://www.vierdaagselogeren.nl/faq' },
    { headline: 'Een extra nacht', body: 'Wie op de aanmelddag al komt, heeft die nacht ook een slaapplek nodig.', source: 'https://www.vierdaagselogeren.nl/gids/wanneer-boeken' },
    { headline: 'Daarna pas zoeken', body: 'Begin met zoeken zodra je nachten, bedden en voorzieningen kent.', source: 'https://www.vierdaagselogeren.nl/gids/wanneer-boeken' },
  ],
  'choose-type': [
    { headline: 'Eerst het type verblijf', body: 'Kies eerst camping, hotel, B&B of een kamer bij een particulier.', source: 'https://www.vierdaagselogeren.nl/' },
    { headline: 'Camping', body: 'Een camping past bij een eigen tent, caravan of camper.', source: 'https://www.vierdaagselogeren.nl/camping' },
    { headline: 'Hotel of B&B', body: 'Een hotel of B&B past als je een eigen bed en douche wilt.', source: 'https://www.vierdaagselogeren.nl/hotels-bb' },
    { headline: 'Daarna de ligging', body: 'Kies daarna de ligging. Centrum en een omliggend dorp vragen een andere planning.', source: 'https://www.vierdaagselogeren.nl/' },
  ],
  'access-start': [
    { headline: 'Reken de route mee', body: 'Reken de route van je slaapplek naar de start mee.', source: 'https://www.vierdaagselogeren.nl/hotels-bb' },
    { headline: 'Dicht bij de Wedren', body: 'Een kamer dicht bij de Wedren kan vervoer schelen.', source: 'https://www.vierdaagselogeren.nl/hotels-bb' },
    { headline: 'Kijk ook naar de ingang', body: 'Kijk ook naar geluid in de straat en de bereikbaarheid van de ingang.', source: 'https://www.vierdaagselogeren.nl/hotels-bb' },
  ],
  'provider-signup': [
    { headline: 'Wat aanmelden inhoudt', body: 'Aanmelden houdt in dat je je accommodatie doorgeeft.', source: 'https://www.vierdaagselogeren.nl/over-ons' },
    { headline: 'Aanmelden is gratis', body: 'Aanmelden is gratis. Wij ontvangen geen boekingscommissie.', source: 'https://www.vierdaagselogeren.nl/over-ons' },
    { headline: 'Eerst controle', body: 'Wij controleren elke aanmelding voordat die zichtbaar wordt.', source: 'https://www.vierdaagselogeren.nl/particuliere-verhuur' },
    { headline: 'Voor wie', body: 'Het platform is bedoeld voor lopers en accommodatieaanbieders in Nijmegen en omgeving.', source: 'https://www.vierdaagselogeren.nl/over-ons' },
  ],
  'provider-review': [
    { headline: 'Na je aanmelding', body: 'Na aanmelding beoordelen wij het aanbod.', source: 'https://www.vierdaagselogeren.nl/over-ons' },
    { headline: 'Welke aanvraag past', body: 'Daarna kijken we welke aanvragen bij het aanbod passen.', source: 'https://www.vierdaagselogeren.nl/over-ons' },
    { headline: 'Welke gegevens', body: 'Nodig zijn naam, plaats, type verblijf en capaciteit.', source: 'https://www.vierdaagselogeren.nl/privacy' },
  ],
  'provider-types': [
    { headline: 'Camping', body: 'Een camping vraagt informatie over plek, sanitair en wat je kunt meenemen.', source: 'https://www.vierdaagselogeren.nl/camping' },
    { headline: 'Hotel of B&B', body: 'Een hotel of B&B vraagt informatie over bedden, douche en ontbijt.', source: 'https://www.vierdaagselogeren.nl/hotels-bb' },
    { headline: 'Particulier', body: 'Particuliere verhuur vraagt duidelijke afspraken over de kamer en de voorzieningen.', source: 'https://www.vierdaagselogeren.nl/particuliere-verhuur' },
    { headline: 'Noem het type', body: 'Noem daarom welk type verblijf je aanbiedt.', source: 'https://www.vierdaagselogeren.nl/over-ons' },
  ],
  'provider-needs': [
    { headline: 'Lopers geven wensen door', body: 'Lopers geven hun wensen door, zoals nachten en het soort verblijf.', source: 'https://www.vierdaagselogeren.nl/faq' },
    { headline: 'De start moet haalbaar zijn', body: 'Een slaapplek moet de route naar de start haalbaar houden.', source: 'https://www.vierdaagselogeren.nl/faq' },
    { headline: 'Een duidelijke omschrijving', body: 'Een duidelijke omschrijving helpt om te zien of jouw plek daarbij past.', source: 'https://www.vierdaagselogeren.nl/particuliere-verhuur' },
  ],
  "camping-checklist": [{"headline": "Vijf campingvragen", "body": "Check deze zaken voor je boekt.", "source": "https://www.vierdaagselogeren.nl/camping"}, {"headline": "Jouw kampeermiddel", "body": "Vraag of je tent, caravan of camper past.", "source": "https://www.vierdaagselogeren.nl/camping"}, {"headline": "Stroom en sanitair", "body": "Controleer wat beschikbaar of inbegrepen is.", "source": "https://www.vierdaagselogeren.nl/camping"}, {"headline": "Rust en toegang", "body": "Vraag naar stiltetijden en toegang na de finish.", "source": "https://www.vierdaagselogeren.nl/camping"}],
  "group-planning": [{"headline": "Met je wandelgroep op pad", "body": "Stem verblijf en vertrektijden vooraf af.", "source": "https://www.vierdaagselogeren.nl/groepsverblijf"}, {"headline": "Eén contactpersoon", "body": "Spreek af wie reserveert en afspraken bevestigt.", "source": "https://www.vierdaagselogeren.nl/groepsverblijf"}, {"headline": "Verschillende starttijden", "body": "Maak het mogelijk zelfstandig te vertrekken.", "source": "https://www.vierdaagselogeren.nl/groepsverblijf"}, {"headline": "Na de laatste dag", "body": "Vraag of bagage kan blijven staan.", "source": "https://www.vierdaagselogeren.nl/groepsverblijf"}],
  "international-trip": [{"headline": "Reis je van ver?", "body": "Plan deelname, reis en verblijf samen.", "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"}, {"headline": "Check de aansluiting", "body": "Controleer je internationale en regionale treinreis.", "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"}, {"headline": "Het laatste stuk", "body": "Plan de route naar het exacte verblijf.", "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"}, {"headline": "Vier vroege ochtenden", "body": "Controleer later ook de evenementdienstregeling.", "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"}],
  "provider-clear-arrival": [{"headline": "Een duidelijke aankomst", "body": "Maak afspraken vóór de gast arriveert.", "source": "https://www.vierdaagselogeren.nl/gastgezin"}, {"headline": "Toegang", "body": "Leg uit hoe iemand vroeg of laat binnenkomt.", "source": "https://www.vierdaagselogeren.nl/gastgezin"}, {"headline": "Voorzieningen", "body": "Noem wat gedeeld en wat privé is.", "source": "https://www.vierdaagselogeren.nl/gastgezin"}, {"headline": "Afspraken", "body": "Bevestig nachten en betaling vooraf.", "source": "https://www.vierdaagselogeren.nl/gastgezin"}],
});

export const GRAPHICS = Object.freeze({
  'prep-booking': {
    kicker: 'Praktische tip',
    headline: 'Begin met zoeken\nzodra je nachten weet.',
    items: ['Bepaal je nachten, bedden en voorzieningen.', 'Je kunt al een vrijblijvende vraag stellen.', 'Vraag naar voorwaarden als je deelname nog niet vaststaat.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/gids/wanneer-boeken',
  },
  'prep-restore': {
    kicker: 'Praktische tip',
    headline: 'Na de wandeldag\nheb je rust nodig.',
    items: ['Een bruikbare slaapplek helpt je de volgende dag opnieuw te starten.', 'Blaren en zware benen horen bij de voorbereiding.', 'Kijk of je de start vanaf je slaapplek kunt bereiken.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/blarenzorg',
  },
  'faq-terms': {
    kicker: 'Checklist',
    headline: 'Vraag de voorwaarden\nvoor je boekt.',
    items: ['Vraag naar annulering als je deelname niet doorgaat.', 'Een aanvraag via Vierdaagse Logeren is geen reservering.', 'Reserveren doe je rechtstreeks bij de aanbieder.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/faq',
  },
  'faq-independent': {
    kicker: 'Praktische uitleg',
    headline: 'Wij helpen je een\nslaapplek te vinden.',
    items: ['Vierdaagse Logeren brengt lopers en aanbieders bij elkaar.', 'Wij zijn onafhankelijk van de officiële organisatie.', 'Een aanvraag is gratis en vrijblijvend.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/over-ons',
  },
  'city-region': {
    kicker: 'Praktische tip',
    headline: 'Buiten Nijmegen?\nKijk hoe je reist.',
    items: ['Een plaats buiten het centrum kan passen.', 'De reis naar de start moet haalbaar blijven.', 'Kijk naar de route, niet alleen naar de plaatsnaam.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/gebied/wijchen',
  },
  'type-private': {
    kicker: 'Checklist',
    headline: 'Een kamer bij een particulier\nvraagt duidelijke afspraken.',
    items: ['Vraag wat bij het verblijf hoort.', 'Vraag hoe je de start bereikt.', 'Leg afspraken vast voordat je reserveert.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/particuliere-verhuur',
  },
  'provider-show': {
    kicker: 'Checklist',
    headline: 'Beschrijf je kamer,\nbedden en afspraken.',
    items: ['Noem het type verblijf.', 'Noem het aantal bedden en de plaats.', 'Noem wat bij het verblijf hoort.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/particuliere-verhuur',
  },
  'provider-ready': {
    kicker: 'Checklist',
    headline: 'Zet op een rij wat je\nkunt aanbieden.',
    items: ['Sanitair, stilte, ontbijt en parkeren verschillen per aanbieder.', 'Die informatie hoort in je aanmelding.', 'Aanmelden is gratis.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/particuliere-verhuur',
  },
  'provider-facts': {
    kicker: 'Praktische uitleg',
    headline: 'Reserveren en betalen\ndoe je rechtstreeks.',
    items: ['Reservering loopt tussen loper en aanbieder.', 'Betaling loopt ook rechtstreeks.', 'Vierdaagse Logeren ontvangt geen boekingscommissie.'],
    sourceLabel: 'Bron: vierdaagselogeren.nl/over-ons',
  },
});

export function formatForTopic(topicId) {
  return TOPIC_FORMAT[topicId] || 'photo';
}
