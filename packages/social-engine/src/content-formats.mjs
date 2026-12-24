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

// Human-written wording; source is stored for internal verification, not printed.
export const CAROUSELS = Object.freeze({
  "search-nights": [
    {
      "headline": "Welke nacht telt mee?",
      "body": "Je Vierdaagse begint vaak vóór de eerste stap.",
      "source": "https://www.vierdaagselogeren.nl/gids/wanneer-boeken"
    },
    {
      "headline": "Denk aan je aanmelding",
      "body": "Kom je al eerder naar Nijmegen? Tel die nacht mee.",
      "source": "https://www.vierdaagselogeren.nl/faq"
    },
    {
      "headline": "Geniet ook van de finish",
      "body": "Bedenk of je meteen vertrekt of nog een nacht blijft.",
      "source": "https://www.vierdaagselogeren.nl/gids/wanneer-boeken"
    },
    {
      "headline": "Jouw week, jouw ritme",
      "body": "Zet al je nachten op een rij en begin met zoeken.",
      "source": "https://www.vierdaagselogeren.nl/gids/wanneer-boeken"
    }
  ],
  "choose-type": [
    {
      "headline": "Wat is jouw ideale slaapplek?",
      "body": "Iedere loper laadt op zijn eigen manier op.",
      "source": "https://www.vierdaagselogeren.nl/"
    },
    {
      "headline": "Team camping",
      "body": "Buitenlucht en je eigen tent, caravan of camper.",
      "source": "https://www.vierdaagselogeren.nl/camping"
    },
    {
      "headline": "Team bed & douche",
      "body": "Kies een hotel, B&B of kamer als je geen kampeerspullen mee wilt.",
      "source": "https://www.vierdaagselogeren.nl/hotels-bb"
    },
    {
      "headline": "En de locatie?",
      "body": "Kijk welke reis naar de start bij jouw planning past.",
      "source": "https://www.vierdaagselogeren.nl/"
    }
  ],
  "access-start": [
    {
      "headline": "Je wekker gaat vroeg genoeg",
      "body": "Denk bij je slaapplek ook aan de route naar de start.",
      "source": "https://www.vierdaagselogeren.nl/hotels-bb"
    },
    {
      "headline": "Hoe kom je er?",
      "body": "Reken je hele reis mee: wandelen, fietsen of vervoer.",
      "source": "https://www.vierdaagselogeren.nl/hotels-bb"
    },
    {
      "headline": "Kan je vroeg de deur uit?",
      "body": "Check ook hoe je zelfstandig vertrekt vanuit het verblijf.",
      "source": "https://www.vierdaagselogeren.nl/hotels-bb"
    }
  ],
  "provider-signup": [
    {
      "headline": "Heb jij plek voor een loper?",
      "body": "Een vrije kamer of kampeerplek kan veel betekenen.",
      "source": "https://www.vierdaagselogeren.nl/over-ons"
    },
    {
      "headline": "Vertel wat je aanbiedt",
      "body": "Een kamer, een huis of een plek voor een tent.",
      "source": "https://www.vierdaagselogeren.nl/over-ons"
    },
    {
      "headline": "Aanmelden is gratis",
      "body": "We bekijken je informatie voordat je aanbod zichtbaar wordt.",
      "source": "https://www.vierdaagselogeren.nl/particuliere-verhuur"
    },
    {
      "headline": "Laat jouw plek zien",
      "body": "Meld jouw accommodatie aan en help lopers op weg.",
      "source": "https://www.vierdaagselogeren.nl/over-ons"
    }
  ],
  "provider-review": [
    {
      "headline": "Van aanbod naar een match",
      "body": "Zo helpen we lopers en aanbieders elkaar te vinden.",
      "source": "https://www.vierdaagselogeren.nl/over-ons"
    },
    {
      "headline": "Laat zien wat je hebt",
      "body": "Vermeld ligging, type verblijf en capaciteit.",
      "source": "https://www.vierdaagselogeren.nl/over-ons"
    },
    {
      "headline": "We kijken met je mee",
      "body": "We beoordelen je aanbod en of aanvragen erbij passen.",
      "source": "https://www.vierdaagselogeren.nl/privacy"
    }
  ],
  "provider-types": [
    {
      "headline": "Ruimte voor een loper?",
      "body": "Elk type verblijf heeft iets eigens.",
      "source": "https://www.vierdaagselogeren.nl/camping"
    },
    {
      "headline": "Kampeerplek",
      "body": "Vertel welk kampeermiddel past en welk sanitair er is.",
      "source": "https://www.vierdaagselogeren.nl/hotels-bb"
    },
    {
      "headline": "Hotel of B&B",
      "body": "Beschrijf je kamers, douches en ontbijtmogelijkheden.",
      "source": "https://www.vierdaagselogeren.nl/particuliere-verhuur"
    },
    {
      "headline": "Een kamer thuis",
      "body": "Maak duidelijke afspraken over toegang en voorzieningen.",
      "source": "https://www.vierdaagselogeren.nl/over-ons"
    }
  ],
  "provider-needs": [
    {
      "headline": "Wat zoekt een wandelgast?",
      "body": "Na kilometers lopen wil je weten waar je aan toe bent.",
      "source": "https://www.vierdaagselogeren.nl/faq"
    },
    {
      "headline": "Een passende slaapplek",
      "body": "Noem welk soort verblijf en welke nachten je aanbiedt.",
      "source": "https://www.vierdaagselogeren.nl/faq"
    },
    {
      "headline": "Een fijne start",
      "body": "Beschrijf hoe je gast vroeg kan vertrekken en wat er geregeld is.",
      "source": "https://www.vierdaagselogeren.nl/particuliere-verhuur"
    }
  ],
  "camping-checklist": [
    {
      "headline": "Klaar om te kamperen?",
      "body": "Vijf dingen om vóór je Vierdaagse te checken.",
      "source": "https://www.vierdaagselogeren.nl/camping"
    },
    {
      "headline": "1. Past je tent of camper?",
      "body": "2. Vraag waar je kunt douchen.",
      "source": "https://www.vierdaagselogeren.nl/camping"
    },
    {
      "headline": "3. Heb je stroom nodig?",
      "body": "4. Kun je er ’s nachts rustig slapen?",
      "source": "https://www.vierdaagselogeren.nl/camping"
    },
    {
      "headline": "5. Hoe kom je op de plek?",
      "body": "Check de toegang na de finish. Bewaar deze vijf vragen.",
      "source": "https://www.vierdaagselogeren.nl/camping"
    }
  ],
  "group-planning": [
    {
      "headline": "Samen lopen. Samen slapen.",
      "body": "Zo hou je het gezellig én overzichtelijk.",
      "source": "https://www.vierdaagselogeren.nl/groepsverblijf"
    },
    {
      "headline": "Wijs één regelaar aan",
      "body": "Spreek af wie reserveert en wie de afspraken deelt.",
      "source": "https://www.vierdaagselogeren.nl/groepsverblijf"
    },
    {
      "headline": "Iedereen z’n eigen tempo",
      "body": "Zorg dat lopers zelfstandig naar de start kunnen.",
      "source": "https://www.vierdaagselogeren.nl/groepsverblijf"
    },
    {
      "headline": "Nog spullen na de finish?",
      "body": "Check vooraf of je bagage op de laatste dag kan blijven staan.",
      "source": "https://www.vierdaagselogeren.nl/groepsverblijf"
    }
  ],
  "international-trip": [
    {
      "headline": "Van ver naar Nijmegen?",
      "body": "Maak van vertrek tot start één plan.",
      "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"
    },
    {
      "headline": "Check je reis",
      "body": "Plan de internationale én regionale aansluiting.",
      "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"
    },
    {
      "headline": "Het laatste stukje",
      "body": "Kijk hoe je vanaf je station bij jouw accommodatie komt.",
      "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"
    },
    {
      "headline": "Vier vroege ochtenden",
      "body": "Controleer voor vertrek de actuele dienstregeling naar je start.",
      "source": "https://www.vierdaagselogeren.nl/gids/internationale-lopers"
    }
  ],
  "provider-clear-arrival": [
    {
      "headline": "Een warm welkom begint vooraf",
      "body": "Zo weet je wandelgast waar hij aan toe is.",
      "source": "https://www.vierdaagselogeren.nl/gastgezin"
    },
    {
      "headline": "Sleutel geregeld?",
      "body": "Leg uit hoe iemand vroeg of laat binnenkomt.",
      "source": "https://www.vierdaagselogeren.nl/gastgezin"
    },
    {
      "headline": "Wat hoort erbij?",
      "body": "Noem welke voorzieningen privé of gedeeld zijn.",
      "source": "https://www.vierdaagselogeren.nl/gastgezin"
    },
    {
      "headline": "Maak het duidelijk",
      "body": "Spreek de nachten, aankomst en betaling vooraf af.",
      "source": "https://www.vierdaagselogeren.nl/gastgezin"
    }
  ]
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

