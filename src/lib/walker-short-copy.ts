export const walkerShortCopy = {
  nl: {
    eyebrow:'20–23 JULI 2027 · NIJMEGEN',
    title:'Overnachten tijdens de Vierdaagse 2027?',
    intro:'Bespaar jezelf het zoekwerk. Geef je voorkeur door en wij bekijken of er een passende slaapplaats voor je is.',
    benefits:['Helemaal gratis','Vrijblijvend','Geen account nodig'],
    formTitle:'Zoek gratis met ons mee',
    formIntro:'Laat je gegevens achter. We nemen contact op als er passend aanbod is.',
    party:'Aantal personen',name:'Naam',email:'E-mailadres',preference:'Hoe wil je overnachten?',
    choose:'Kies je voorkeur',types:['Geen voorkeur','Tent of caravan','Camper','Hotel','B&B','Bij iemand thuis / gastgezin','Groepsverblijf'],
    consent:'Ik geef toestemming om mijn aanvraag te verwerken en mij hierover te mailen.',
    sharing:'We delen je contactgegevens alleen na afzonderlijke toestemming, ook bij een betaalde introductie.',
    policy:'Privacyverklaring',button:'Help mij een slaapplaats vinden',note:'Gratis en vrijblijvend. Geen reservering of garantie op een slaapplaats.',
    successTitle:'Je staat op onze lijst!',success:'Bedankt voor je aanmelding. We nemen per e-mail contact met je op als er passend aanbod is.',
    error:'Je aanmelding is nog niet opgeslagen. Probeer het opnieuw.',busy:'Aanmelden…',
    info:'Alles over overnachten tijdens de Vierdaagse'
  },
  en: {
    eyebrow:'20–23 JULY 2027 · NIJMEGEN',
    title:'Looking for a place to stay for the Four Days Marches 2027?',
    intro:'Save yourself the search. Tell us your preference and we will review options that may suit you.',
    benefits:['Completely free','No obligation','No account needed'],
    formTitle:'Let us help you find a stay',
    formIntro:'Leave your details. We will contact you if there is a suitable offer.',
    party:'People',name:'Name',email:'Email address',preference:'How would you like to stay?',
    choose:'Choose your preference',types:['No preference','Tent or caravan','Motorhome','Hotel','B&B','Private room / host family','Group stay'],
    consent:'I consent to processing my request and receiving emails about it.',
    sharing:'We only share your contact details after separate consent, including for a paid introduction.',
    policy:'Privacy notice',button:'Help me find a place to stay',note:'Free and non-binding. No reservation or guarantee of availability.',
    successTitle:'You are on our list!',success:'Thank you for registering. We will contact you by email if there is a suitable offer.',
    error:'Your request has not been saved. Please try again.',busy:'Submitting…',
    info:'Everything about staying during the Four Days Marches'
  },
  de: {
    eyebrow:'20.–23. JULI 2027 · NIJMEGEN',
    title:'Eine Unterkunft für die Vierdaagse 2027 gesucht?',
    intro:'Spare dir die Suche. Teile uns deinen Wunsch mit, und wir prüfen passende Schlafmöglichkeiten.',
    benefits:['Völlig kostenlos','Unverbindlich','Kein Konto nötig'],
    formTitle:'Wir helfen dir kostenlos bei der Suche',
    formIntro:'Hinterlasse deine Daten. Bei einem passenden Angebot melden wir uns.',
    party:'Personen',name:'Name',email:'E-Mail-Adresse',preference:'Wie möchtest du übernachten?',
    choose:'Wähle deine Präferenz',types:['Keine Präferenz','Zelt oder Wohnwagen','Wohnmobil','Hotel','B&B','Privatzimmer / Gastfamilie','Gruppenunterkunft'],
    consent:'Ich stimme der Verarbeitung meiner Anfrage und dazugehörigen E-Mails zu.',
    sharing:'Wir geben Kontaktdaten erst nach gesonderter Einwilligung weiter, auch bei vergüteter Vermittlung.',
    policy:'Datenschutz',button:'Hilf mir, einen Schlafplatz zu finden',note:'Kostenlos und unverbindlich. Keine Reservierung oder Verfügbarkeitsgarantie.',
    successTitle:'Du stehst auf unserer Liste!',success:'Danke für deine Anmeldung. Bei einem passenden Angebot melden wir uns per E-Mail.',
    error:'Deine Anmeldung wurde noch nicht gespeichert. Bitte erneut versuchen.',busy:'Anmelden…',
    info:'Alles zum Übernachten während der Vierdaagse'
  }
} as const;
export const stayValues = ['other','camping','camper','hotel','bb','private','group'] as const;
export type StayValue = typeof stayValues[number];
