const stay = {
  walker: {
    nl: { other:'Geen voorkeur', camping:'Tent of caravan', camper:'Camper', hotel:'Hotel', bb:'B&B', private:'Bij iemand thuis / gastgezin', group:'Groepsverblijf', holiday_home:'Vakantiewoning' },
    en: { other:'No preference', camping:'Tent or caravan', camper:'Motorhome', hotel:'Hotel', bb:'B&B', private:'Private room / host family', group:'Group stay', holiday_home:'Holiday home' },
    de: { other:'Keine Präferenz', camping:'Zelt oder Wohnwagen', camper:'Wohnmobil', hotel:'Hotel', bb:'B&B', private:'Privatzimmer / Gastfamilie', group:'Gruppenunterkunft', holiday_home:'Ferienhaus' },
  },
  provider: {
    nl: { other:'Anders', camping:'Camping', camper:'Camperplaats', hotel:'Hotel', bb:'B&B', private:'Particulier verblijf', group:'Groepsverblijf', holiday_home:'Vakantiewoning' },
    en: { other:'Other', camping:'Campsite', camper:'Camper pitch', hotel:'Hotel', bb:'B&B', private:'Private accommodation', group:'Group stay', holiday_home:'Holiday home' },
    de: { other:'Sonstiges', camping:'Campingplatz', camper:'Wohnmobilstellplatz', hotel:'Hotel', bb:'B&B', private:'Privatunterkunft', group:'Gruppenunterkunft', holiday_home:'Ferienhaus' },
  },
};

const copy = {
  walker: {
    nl: {
      subject: 'Je zoekvraag bij Vierdaagse Logeren is binnen',
      title: 'Je staat op onze lijst',
      pageIntro: 'Bedankt. We hebben je zoekvraag ontvangen en sturen een bevestiging naar je e-mailadres.',
      emailIntro: name => `Bedankt, ${name}. We hebben je zoekvraag ontvangen.`,
      pointsTitle: 'Wat je kunt verwachten',
      points: [
        'We bekijken je wensen en mailen je als er een passende slaapplaats is.',
        'Dit is gratis en vrijblijvend. Het is geen reservering en geen garantie op een plek.',
        'Boeken doe je later rechtstreeks bij de aanbieder.',
        'Je gegevens delen we pas nadat je akkoord geeft voor een specifieke partner.',
      ],
      summaryTitle: 'Dit hebben we ontvangen',
      labels: { name:'Naam', email:'E-mail', stay:'Verblijf', people:'Personen', town:'Plaats', message:'Bericht' },
      note: 'Vragen? Antwoord op deze mail.',
      ask: 'Stel een vraag',
      guideLabel: 'Lees de verblijfsgids',
      guidePath: '/gids/overnachten/',
    },
    en: {
      subject: 'Your stay request for Vierdaagse Logeren is in',
      title: 'You are on our list',
      pageIntro: 'Thank you. We have received your request and sent a confirmation to your email address.',
      emailIntro: name => `Thank you, ${name}. We have received your request.`,
      pointsTitle: 'What to expect',
      points: [
        'We review what you need and email you if there is a suitable place to stay.',
        'This is free and without obligation. It is not a reservation and not a guarantee of a place.',
        'You book later, directly with the provider.',
        'We only share your details after you approve a specific partner.',
      ],
      summaryTitle: 'This is what we received',
      labels: { name:'Name', email:'Email', stay:'Stay', people:'People', town:'Town', message:'Message' },
      note: 'Questions? Reply to this email.',
      ask: 'Ask a question',
      guideLabel: 'Read the stay guide',
      guidePath: '/gids/overnachten/',
    },
    de: {
      subject: 'Deine Suchanfrage bei Vierdaagse Logeren ist eingegangen',
      title: 'Du stehst auf unserer Liste',
      pageIntro: 'Danke. Wir haben deine Anfrage erhalten und schicken eine Bestätigung an deine E-Mail-Adresse.',
      emailIntro: name => `Danke, ${name}. Wir haben deine Anfrage erhalten.`,
      pointsTitle: 'Was du erwarten kannst',
      points: [
        'Wir prüfen deine Wünsche und schreiben dir, wenn es eine passende Unterkunft gibt.',
        'Das ist kostenlos und unverbindlich. Es ist keine Reservierung und keine Garantie auf einen Schlafplatz.',
        'Buchen tust du später direkt beim Anbieter.',
        'Deine Daten geben wir erst weiter, wenn du einem konkreten Partner zustimmst.',
      ],
      summaryTitle: 'Das haben wir erhalten',
      labels: { name:'Name', email:'E-Mail', stay:'Unterkunft', people:'Personen', town:'Ort', message:'Nachricht' },
      note: 'Fragen? Antworte auf diese E-Mail.',
      ask: 'Frage stellen',
      guideLabel: 'Unterkunftsratgeber lesen',
      guidePath: '/gids/overnachten/',
    },
  },
  provider: {
    nl: {
      subject: 'Je aanbod bij Vierdaagse Logeren is binnen',
      title: 'Je aanbod is ontvangen',
      pageIntro: 'Bedankt. We hebben je aanmelding ontvangen en sturen een bevestiging naar je e-mailadres.',
      emailIntro: name => `Bedankt, ${name}. We hebben je aanbod ontvangen.`,
      pointsTitle: 'Wat je kunt verwachten',
      points: [
        'We beoordelen je aanbod en nemen contact op om de mogelijkheden te bespreken.',
        'Je aanbod staat nog niet op de site. Dat volgt pas na de beoordeling.',
        'Aanmelden is gratis. Reservering en betaling regel je zelf met de wandelaar.',
        'Contactgegevens van lopers delen we pas na hun akkoord.',
      ],
      summaryTitle: 'Dit hebben we ontvangen',
      labels: { name:'Naam', email:'E-mail', stay:'Verblijf', people:'Capaciteit', town:'Plaats', message:'Bericht', phone:'Telefoon' },
      note: 'Vragen? Antwoord op deze mail.',
      ask: 'Stel een vraag',
      guideLabel: 'Lees de gastgezingids',
      guidePath: '/gastgezin/',
    },
    en: {
      subject: 'Your accommodation offer for Vierdaagse Logeren is in',
      title: 'Your offer has been received',
      pageIntro: 'Thank you. We have received your registration and sent a confirmation to your email address.',
      emailIntro: name => `Thank you, ${name}. We have received your offer.`,
      pointsTitle: 'What to expect',
      points: [
        'We review your offer and contact you to discuss the possibilities.',
        'Your offer is not on the site yet. That happens after the review.',
        'Registration is free. You arrange the booking and payment directly with the walker.',
        'We only share a walker\'s contact details after their approval.',
      ],
      summaryTitle: 'This is what we received',
      labels: { name:'Name', email:'Email', stay:'Stay', people:'Capacity', town:'Town', message:'Message', phone:'Phone' },
      note: 'Questions? Reply to this email.',
      ask: 'Ask a question',
      guideLabel: 'Read the host guide',
      guidePath: '/gastgezin/',
    },
    de: {
      subject: 'Dein Unterkunftsangebot bei Vierdaagse Logeren ist eingegangen',
      title: 'Dein Angebot ist eingegangen',
      pageIntro: 'Danke. Wir haben deine Anmeldung erhalten und schicken eine Bestätigung an deine E-Mail-Adresse.',
      emailIntro: name => `Danke, ${name}. Wir haben dein Angebot erhalten.`,
      pointsTitle: 'Was du erwarten kannst',
      points: [
        'Wir prüfen dein Angebot und melden uns, um die Möglichkeiten zu besprechen.',
        'Dein Angebot steht noch nicht auf der Website. Das folgt erst nach der Prüfung.',
        'Die Anmeldung ist kostenlos. Buchung und Zahlung regelst du selbst mit dem Wanderer.',
        'Kontaktdaten von Wanderern geben wir erst nach deren Zustimmung weiter.',
      ],
      summaryTitle: 'Das haben wir erhalten',
      labels: { name:'Name', email:'E-Mail', stay:'Unterkunft', people:'Kapazität', town:'Ort', message:'Nachricht', phone:'Telefon' },
      note: 'Fragen? Antworte auf diese E-Mail.',
      ask: 'Frage stellen',
      guideLabel: 'Gastgeberratgeber lesen',
      guidePath: '/gastgezin/',
    },
  },
};

function localeOf(locale) {
  return locale === 'en' || locale === 'de' ? locale : 'nl';
}

export function signupOutcome(kind, locale) {
  const language = localeOf(locale);
  const text = copy[kind === 'provider' ? 'provider' : 'walker'][language];
  const prefix = language === 'nl' ? '' : `/${language}`;
  return {
    ...text,
    guideHref: `https://www.vierdaagselogeren.nl${prefix}${text.guidePath}`,
    stayName: value => stay[kind === 'provider' ? 'provider' : 'walker'][language][value] || value || '',
  };
}
