export const walkerShortCopy = {
  nl: {
    eyebrow:'20–23 JULI 2027 · NIJMEGEN',
    title:'Overnachten tijdens de Vierdaagse 2027?',
    intro:"Vierdaagse Logeren helpt wandelaars gratis zoeken naar een passende slaapplaats in en rond Nijmegen. Geef je wensen door voor een camping, kamer, gastgezin of groepsverblijf. Wij zoeken mee; je boekt rechtstreeks bij de aanbieder.",
    benefits:['Helemaal gratis','Vrijblijvend','Geen account nodig'],
    formTitle:'Wij helpen jou zoeken!',
    formIntro:"Slaapplaatsen zijn schaars. Geef je wensen door; bij passend aanbod mailen we je.",
    party:'Aantal personen',name:'Naam',email:'E-mailadres',preference:"Verblijfvoorkeur",
    choose:'Kies je voorkeur',types:['Geen voorkeur','Tent of caravan','Camper','Hotel','B&B','Bij iemand thuis / gastgezin','Groepsverblijf'],
    consent:"Vierdaagse Logeren mag mijn aanvraag verwerken en mij mailen over passende slaapplaatsen voor de Vierdaagse 2027.",
    sharing:"Ik ontvang ook graag passend aanbod per mail van accommodatiepartners (optioneel).",
    partnerExplain:"Gegevens delen we pas na jouw akkoord voor een specifieke partner. Wij kunnen hiervoor een vergoeding ontvangen. Ook zonder deze keuze zoeken we mee. Toestemming intrekken kan altijd.",
    policy:'Privacyverklaring',button:"Ja, zoek met mij mee!",note:"Gratis en vrijblijvend. Geen reservering of garantie.",
    successTitle:'Je staat op onze lijst!',success:"Bedankt voor je aanmelding! We mailen je zodra we een passende mogelijkheid hebben. Een aanmelding is geen reservering.",
    error:'Je aanmelding is nog niet opgeslagen. Probeer het opnieuw.',busy:'Aanmelden…',
    info:'Alles over overnachten tijdens de Vierdaagse'
  },
  en: {
    eyebrow:'20–23 JULY 2027 · NIJMEGEN',
    title:'Looking for a place to stay for the Four Days Marches 2027?',
    intro:"Vierdaagse Logeren helps walkers find accommodation in and around Nijmegen free of charge. Tell us your preference for a campsite, room, host family or group stay. We help you search; you book directly with the provider.",
    benefits:['Completely free','No obligation','No account needed'],
    formTitle:'Let us help you find a stay',
    formIntro:"Places to stay are limited. Tell us what you need; we'll email you if we find a suitable offer.",
    party:'People',name:'Name',email:'Email address',preference:"Accommodation preference",
    choose:'Choose your preference',types:['No preference','Tent or caravan','Motorhome','Hotel','B&B','Private room / host family','Group stay'],
    consent:"I allow Vierdaagse Logeren to process my request and email me about suitable stays for the Four Days Marches 2027.",
    sharing:"I'd also like suitable offers by email from accommodation partners (optional).",
    partnerExplain:"We only share your details after you approve a specific partner. We may receive a fee. We'll help you search either way. You can withdraw consent at any time.",
    policy:'Privacy notice',button:"Yes, help me find a stay!",note:"Free and non-binding. No reservation or guarantee.",
    successTitle:'You are on our list!',success:"Thank you for registering! We will email you if we find a suitable option. Registration is not a reservation.",
    error:'Your request has not been saved. Please try again.',busy:'Submitting…',
    info:'Everything about staying during the Four Days Marches'
  },
  de: {
    eyebrow:'20.–23. JULI 2027 · NIJMEGEN',
    title:'Eine Unterkunft für die Vierdaagse 2027 gesucht?',
    intro:"Vierdaagse Logeren hilft Wanderern kostenlos bei der Unterkunftssuche in und um Nijmegen. Nenne uns deinen Wunsch: Campingplatz, Zimmer, Gastfamilie oder Gruppenunterkunft. Wir helfen bei der Suche; du buchst direkt beim Anbieter.",
    benefits:['Völlig kostenlos','Unverbindlich','Kein Konto nötig'],
    formTitle:'Wir helfen dir kostenlos bei der Suche',
    formIntro:"Schlafplätze sind knapp. Teile uns deine Wünsche mit. Bei passenden Angeboten mailen wir dir.",
    party:'Personen',name:'Name',email:'E-Mail-Adresse',preference:"Unterkunftswunsch",
    choose:'Wähle deine Präferenz',types:['Keine Präferenz','Zelt oder Wohnwagen','Wohnmobil','Hotel','B&B','Privatzimmer / Gastfamilie','Gruppenunterkunft'],
    consent:"Vierdaagse Logeren darf meine Anfrage bearbeiten und mir passende Unterkünfte zur Vierdaagse 2027 per E-Mail anbieten.",
    sharing:"Ich möchte auch passende Angebote per E-Mail von Unterkunftspartnern erhalten (optional).",
    partnerExplain:"Daten teilen wir erst nach deiner Zustimmung zum konkreten Partner. Dafür können wir eine Vergütung erhalten. Wir helfen dir auch ohne diese Auswahl. Ein Widerruf ist jederzeit möglich.",
    policy:'Datenschutz',button:"Ja, helft mir bei der Suche!",note:"Kostenlos und unverbindlich. Keine Reservierung oder Garantie.",
    successTitle:'Du stehst auf unserer Liste!',success:"Danke für deine Anmeldung! Bei einer passenden Möglichkeit melden wir uns per E-Mail. Die Anmeldung ist keine Reservierung.",
    error:'Deine Anmeldung wurde noch nicht gespeichert. Bitte erneut versuchen.',busy:'Anmelden…',
    info:'Alles zum Übernachten während der Vierdaagse'
  }
} as const;
export const stayValues = ['other','camping','camper','hotel','bb','private','group'] as const;
export type StayValue = typeof stayValues[number];
