export const walkerShortCopy = {
  nl: {
    eyebrow:'20–23 JULI 2027 · NIJMEGEN',
    title:'Overnachten tijdens de Vierdaagse 2027?',
    intro:"Tijdens de Vierdaagse is het aantal slaapplaatsen in Nijmegen en omgeving beperkt. Waarom alles zelf afzoeken? Meld je gratis aan. Wij zoeken ook via accommodatiepartners naar passende opties.",
    benefits:['Helemaal gratis','Vrijblijvend','Geen account nodig'],
    formTitle:'Wij helpen jou zoeken!',
    formIntro:"Vertel ons wat je zoekt. Bij passend aanbod ontvang je een e-mail van ons of, na jouw akkoord, rechtstreeks van een accommodatiepartner.",
    party:'Aantal personen',name:'Naam',email:'E-mailadres',preference:'Hoe wil je overnachten?',
    choose:'Kies je voorkeur',types:['Geen voorkeur','Tent of caravan','Camper','Hotel','B&B','Bij iemand thuis / gastgezin','Groepsverblijf'],
    consent:"Ik geef Vierdaagse Logeren toestemming om mijn aanvraag te verwerken en mij per e-mail te informeren over passende overnachtingsopties voor de Vierdaagse 2027.",
    sharing:"Ik wil ook rechtstreeks per e-mail aanbod ontvangen van passende accommodatiepartners (optioneel).",
    partnerExplain:"We noemen eerst de betreffende partner en vragen je akkoord voor het delen van je naam, e-mailadres, verblijfvoorkeur en aantal personen. Wij kunnen hiervoor een vergoeding ontvangen. Zonder deze keuze zoeken we ook voor je mee. Je kunt je toestemming altijd intrekken.",
    policy:'Privacyverklaring',button:'Help mij een slaapplaats vinden',note:'Gratis en vrijblijvend. Geen reservering of garantie op een slaapplaats.',
    successTitle:'Je staat op onze lijst!',success:"Bedankt voor je aanmelding! We mailen je zodra we een passende mogelijkheid hebben. Een aanmelding is geen reservering.",
    error:'Je aanmelding is nog niet opgeslagen. Probeer het opnieuw.',busy:'Aanmelden…',
    info:'Alles over overnachten tijdens de Vierdaagse'
  },
  en: {
    eyebrow:'20–23 JULY 2027 · NIJMEGEN',
    title:'Looking for a place to stay for the Four Days Marches 2027?',
    intro:"Accommodation in and around Nijmegen is limited during the Four Days Marches. Why search everywhere yourself? Register for free. We also explore suitable options through accommodation partners.",
    benefits:['Completely free','No obligation','No account needed'],
    formTitle:'Let us help you find a stay',
    formIntro:"Tell us what you need. If we find a suitable offer, you will receive an email from us or, after your approval, directly from an accommodation partner.",
    party:'People',name:'Name',email:'Email address',preference:'How would you like to stay?',
    choose:'Choose your preference',types:['No preference','Tent or caravan','Motorhome','Hotel','B&B','Private room / host family','Group stay'],
    consent:"I consent to Vierdaagse Logeren processing my enquiry and emailing me about suitable accommodation options for the Four Days Marches 2027.",
    sharing:"I would also like to receive suitable offers directly by email from accommodation partners (optional).",
    partnerExplain:"We first identify the partner and ask for approval to share your name, email, accommodation preference and party size. We may receive a fee for this introduction. We will also help without this option. You can withdraw consent at any time.",
    policy:'Privacy notice',button:'Help me find a place to stay',note:'Free and non-binding. No reservation or guarantee of availability.',
    successTitle:'You are on our list!',success:"Thank you for registering! We will email you if we find a suitable option. Registration is not a reservation.",
    error:'Your request has not been saved. Please try again.',busy:'Submitting…',
    info:'Everything about staying during the Four Days Marches'
  },
  de: {
    eyebrow:'20.–23. JULI 2027 · NIJMEGEN',
    title:'Eine Unterkunft für die Vierdaagse 2027 gesucht?',
    intro:"Während der Vierdaagse sind Schlafplätze in Nijmegen und Umgebung begrenzt. Warum alles selbst suchen? Melde dich kostenlos an. Wir prüfen auch passende Angebote über Unterkunftspartner.",
    benefits:['Völlig kostenlos','Unverbindlich','Kein Konto nötig'],
    formTitle:'Wir helfen dir kostenlos bei der Suche',
    formIntro:"Sag uns, was du suchst. Bei einem passenden Angebot erhältst du eine E-Mail von uns oder nach deiner Zustimmung direkt von einem Unterkunftspartner.",
    party:'Personen',name:'Name',email:'E-Mail-Adresse',preference:'Wie möchtest du übernachten?',
    choose:'Wähle deine Präferenz',types:['Keine Präferenz','Zelt oder Wohnwagen','Wohnmobil','Hotel','B&B','Privatzimmer / Gastfamilie','Gruppenunterkunft'],
    consent:"Ich stimme zu, dass Vierdaagse Logeren meine Anfrage verarbeitet und mich per E-Mail über passende Unterkünfte zur Vierdaagse 2027 informiert.",
    sharing:"Ich möchte auch passende Angebote direkt per E-Mail von Unterkunftspartnern erhalten (optional).",
    partnerExplain:"Wir nennen zuerst den konkreten Partner und bitten um Zustimmung zur Weitergabe von Name, E-Mail, Unterkunftswunsch und Personenzahl. Wir können dafür eine Vergütung erhalten. Auch ohne diese Option helfen wir dir bei der Suche. Du kannst deine Einwilligung jederzeit widerrufen.",
    policy:'Datenschutz',button:'Hilf mir, einen Schlafplatz zu finden',note:'Kostenlos und unverbindlich. Keine Reservierung oder Verfügbarkeitsgarantie.',
    successTitle:'Du stehst auf unserer Liste!',success:"Danke für deine Anmeldung! Bei einer passenden Möglichkeit melden wir uns per E-Mail. Die Anmeldung ist keine Reservierung.",
    error:'Deine Anmeldung wurde noch nicht gespeichert. Bitte erneut versuchen.',busy:'Anmelden…',
    info:'Alles zum Übernachten während der Vierdaagse'
  }
} as const;
export const stayValues = ['other','camping','camper','hotel','bb','private','group'] as const;
export type StayValue = typeof stayValues[number];
