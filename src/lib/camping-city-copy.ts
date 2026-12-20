import type { Locale } from '../i18n/ui';

export interface CampingCityCopy {
  title: string;
  description: string;
  heading: string;
  intro: string;
  sections: Array<{ heading: string; body: string }>;
  areaPath?: string;
}

type CityCopyMap = Record<string, Record<Locale, CampingCityCopy>>;

const copy: CityCopyMap = {
  nijmegen: {
    nl: {
      title: 'Camping Nijmegen Vierdaagse 2027',
      description: 'Camping in Nijmegen tijdens de Vierdaagse 2027: waar je zoekt, hoe je naar de Wedren reist en wat je vooraf controleert. Geen verzonnen beschikbaarheid.',
      heading: 'Camping Nijmegen tijdens de Vierdaagse 2027',
      intro: 'Wie “camping Nijmegen” zoekt voor de Vierdaagse, zoekt meestal een kampeerplek van waaruit de Wedren haalbaar blijft. Campings liggen vooral aan de randen van de stad en in omliggende dorpen, niet in het centrum. Deze pagina helpt je die zoektocht te ordenen zonder onbevestigde vrije plaatsen te beloven.',
      areaPath: '/gebied/nijmegen-centrum',
      sections: [
        { heading: 'In de stad of rond Nijmegen kamperen?', body: 'Een camping met Nijmegen in de naam of in de gemeentegrens is niet automatisch dicht bij de start. Kijk naar het exacte adres, de fiets- of busroute naar de Wedren en de terugweg na een late finish. Hatert, Dukenburg of een terrein aan de stadsrand vragen een andere ochtendrit dan een plek bij Lent of de Ooijpolder.' },
        { heading: 'Waar let je op bij een camping in Nijmegen?', body: 'Vraag naar sanitair, stroom, nachtrust, aankomst na sluitingstijd en of supporters het terrein op mogen. Controleer ook parkeren voor auto of camper en of je fiets veilig kunt stallen. Openbare bronnen over 2027 staan op het campingoverzicht; een bronvermelding is geen bewijs dat er nog plaats is.' },
        { heading: 'Alternatieven als campings in Nijmegen vol zitten', body: 'Kijk daarna naar Groesbeek, Berg en Dal, Malden, Beuningen, Wijchen en Mook. Een hotel, B&B of gastgezin kan een plan B zijn als je geen kampeeruitrusting wilt meenemen. Geef je wensen door via het formulier; een aanvraag is geen reservering.' },
      ],
    },
    en: {
      title: 'Camping in Nijmegen for the Four Days Marches 2027',
      description: 'How to look for a campsite in or around Nijmegen for the 2027 Four Days Marches: travel to the Wedren, what to check, and nearby alternatives.',
      heading: 'Camping in Nijmegen during the Four Days Marches 2027',
      intro: 'Campsites for the event are mostly on the edge of the city or in nearby villages, not in the centre. Use the exact address and the morning route to the Wedren. We do not publish unconfirmed vacancies.',
      areaPath: '/gebied/nijmegen-centrum',
      sections: [
        { heading: 'City edge or surrounding villages?', body: 'A Nijmegen label does not prove a short trip to the start. Compare the real cycling or bus route, including the return after a late finish.' },
        { heading: 'What to check', body: 'Ask about sanitary facilities, electricity, quiet hours, late arrival, parking and bicycle storage. Public 2027 references are listed on the campsite overview.' },
        { heading: 'If nearby sites are full', body: 'Look at Groesbeek, Berg en Dal, Malden, Beuningen, Wijchen and Mook, or consider a hotel, B&B or private room. An enquiry is not a booking.' },
      ],
    },
    de: {
      title: 'Camping Nijmegen Vierdaagse 2027',
      description: 'Camping in Nijmegen zur Vierdaagse 2027: Suche, Weg zur Wedren und worauf du achten solltest. Keine erfundenen freien Plätze.',
      heading: 'Camping in Nijmegen während der Vierdaagse 2027',
      intro: 'Campingplätze liegen vor allem am Stadtrand und in umliegenden Dörfern, nicht im Zentrum. Prüfe die genaue Adresse und den Morgenweg zur Wedren. Wir veröffentlichen keine unbestätigte Verfügbarkeit.',
      areaPath: '/gebied/nijmegen-centrum',
      sections: [
        { heading: 'Stadtrand oder Umland?', body: 'Die Bezeichnung Nijmegen sagt wenig über den Weg zum Start. Vergleiche Rad- oder Busroute und den Rückweg nach einem späten Zieleinlauf.' },
        { heading: 'Worauf achten?', body: 'Frage nach Sanitäranlagen, Strom, Nachtruhe, später Ankunft, Parkplatz und Fahrradabstellplatz. Öffentliche Hinweise für 2027 stehen in der Campingübersicht.' },
        { heading: 'Wenn Plätze voll sind', body: 'Prüfe Groesbeek, Berg en Dal, Malden, Beuningen, Wijchen und Mook oder ein Hotel, B&B bzw. Privatzimmer. Eine Anfrage ist keine Buchung.' },
      ],
    },
  },
  lent: cityCopy('Lent', '/gebied/lent', {
    nl: ['Camping Lent tijdens de Vierdaagse', 'Kamperen in Lent betekent meestal de Waal oversteken naar de Wedren. Vergelijk Waalbrug, De Oversteek en station Nijmegen Lent vanaf het exacte adres.', 'Lent ligt ten noorden van de Waal. Een korte afstand op de kaart is niet hetzelfde als een eenvoudige ochtendroute tijdens de evenementweek.'],
    en: ['Camping in Lent for the Four Days Marches', 'A stay in Lent usually means crossing the Waal to reach the Wedren. Compare the bridges and Nijmegen Lent station from the exact address.', 'Lent is north of the river. Map distance is not the same as an easy event-week morning route.'],
    de: ['Camping Lent zur Vierdaagse', 'Wer in Lent übernachtet, muss meist die Waal zur Wedren überqueren. Vergleiche Brücken und Bahnhof Nijmegen Lent ab der genauen Adresse.', 'Lent liegt nördlich des Flusses. Die Kartenentfernung ist nicht dasselbe wie ein einfacher Morgenweg.'],
  }),
  groesbeek: cityCopy('Groesbeek', '/gebied/groesbeek', {
    nl: ['Camping Groesbeek Vierdaagse 2027', 'Groesbeek heeft meerdere kampeer- en verblijfsmogelijkheden in het heuvelgebied. Plan de fietsroute over of langs de stuwwal, inclusief de terugrit bergop.', 'Er is geen regulier reizigerstreinstation in Groesbeek. Bus of fiets naar de Wedren moet je per adres toetsen. Klein Amerika publiceert zelf informatie over extra kampeerplaatsen; beschikbaarheid bevestig je bij de aanbieder.'],
    en: ['Camping in Groesbeek for the Four Days Marches 2027', 'Groesbeek offers camping options in the hills. Plan the ridge route, including the uphill return.', 'There is no regular passenger station. Check bus or bicycle travel per address. Confirm any 2027 pitch directly with the provider.'],
    de: ['Camping Groesbeek Vierdaagse 2027', 'Groesbeek bietet Campingmöglichkeiten im Hügelland. Plane die Route über den Höhenzug inklusive Rückweg bergauf.', 'Es gibt keinen regulären Personenbahnhof. Prüfe Bus oder Rad pro Adresse und bestätige freie Plätze direkt.'],
  }),
  'berg-en-dal': cityCopy('Berg en Dal', '/gebied/berg-en-dal', {
    nl: ['Camping Berg en Dal tijdens de Vierdaagse', 'Berg en Dal kan zowel het dorp als de ruimere gemeente betekenen. Vraag het exacte kampeeradres en bekijk het hoogteprofiel naar de Wedren.', 'Twee terreinen met dezelfde afstand kunnen een verschillend zware fietsrit hebben. Controleer busopties, nachtrust en of je na de finish nog bij je kampeerspullen kunt.'],
    en: ['Camping in Berg en Dal during the Four Days Marches', 'Berg en Dal may mean the village or the wider municipality. Check the exact pitch address and elevation to the Wedren.', 'Equal distances can mean very different cycling effort. Check buses, quiet hours and access after finishing.'],
    de: ['Camping Berg en Dal zur Vierdaagse', 'Berg en Dal kann das Dorf oder die Gemeinde meinen. Prüfe die genaue Platzadresse und das Höhenprofil zur Wedren.', 'Gleiche Entfernungen können unterschiedlichen Radaufwand bedeuten. Prüfe Bus, Nachtruhe und Zugang nach dem Ziel.'],
  }),
  malden: cityCopy('Malden', '/gebied/malden', {
    nl: ['Camping Malden Vierdaagse', 'Malden ligt direct ten zuiden van Nijmegen. Een camping hier kan passen als je wilt fietsen en buiten de binnenstad wilt slapen.', 'Heumensoord ligt in deze regio, maar de civiele start is de Wedren. Reken de route vanaf het kampeeradres, niet vanaf een bekende evenementennaam.'],
    en: ['Camping in Malden for the Four Days Marches', 'Malden lies just south of Nijmegen and may suit cyclists staying outside the centre.', 'Heumensoord is nearby, but civilian walkers start at the Wedren. Plan from the campsite address.'],
    de: ['Camping Malden Vierdaagse', 'Malden liegt südlich von Nijmegen und kann für Radfahrer außerhalb des Zentrums passen.', 'Heumensoord liegt in der Nähe; zivile Teilnehmer starten an der Wedren. Plane ab der Campingadresse.'],
  }),
  wijchen: cityCopy('Wijchen', '/gebied/wijchen', {
    nl: ['Camping Wijchen tijdens de Vierdaagse', 'Wijchen ligt ten westen van Nijmegen en heeft een treinstation. Een camping in het buitengebied is iets anders dan een plek bij het station.', 'Neem de eerste en laatste kilometers mee, ook op de terugweg. Controleer of vroege treinen op jouw starttijd aansluiten.'],
    en: ['Camping in Wijchen during the Four Days Marches', 'Wijchen is west of Nijmegen and has a railway station. A rural pitch differs from a site near the station.', 'Include first and last miles both ways, and check whether early trains fit your start.'],
    de: ['Camping Wijchen zur Vierdaagse', 'Wijchen liegt westlich von Nijmegen und hat einen Bahnhof. Ein ländlicher Platz unterscheidet sich von einem Platz am Bahnhof.', 'Rechne erste und letzte Kilometer in beide Richtungen und prüfe frühe Züge.'],
  }),
  beuningen: cityCopy('Beuningen', '/gebied/beuningen', {
    nl: ['Camping Beuningen Vierdaagse', 'Beuningen ligt westelijk van Nijmegen aan de zuidkant van de Waal. Je hoeft niet vanzelfsprekend een grote rivier over om de stad te bereiken.', 'Vergelijk fietsroute en bus vanaf het exacte kampeeradres. Een overstap via Dukenburg moet je inclusief wachttijd toetsen.'],
    en: ['Camping in Beuningen for the Four Days Marches', 'Beuningen lies west of Nijmegen, south of the Waal. Reaching the city need not require a major river crossing.', 'Compare cycling and bus routes from the exact pitch. Include any transfer time.'],
    de: ['Camping Beuningen Vierdaagse', 'Beuningen liegt westlich von Nijmegen südlich der Waal. Eine große Flussquerung ist nicht zwangsläufig nötig.', 'Vergleiche Rad und Bus ab der genauen Adresse und rechne Umstiege ein.'],
  }),
  mook: cityCopy('Mook', '/gebied/mook', {
    nl: ['Camping Mook tijdens de Vierdaagse', 'Mook ligt aan de Maas, aan de rand van het heuvelgebied. Wie fietst, moet afstand én hellingen bekijken.', 'Station Mook-Molenhoek ligt niet bij ieder terrein op loopafstand. Raadpleeg actuele Maaslijn-informatie voordat je op de trein plant.'],
    en: ['Camping in Mook during the Four Days Marches', 'Mook lies beside the Maas at the edge of the hills. Check gradients as well as distance.', 'Mook-Molenhoek station is not walkable from every site. Check current Maaslijn information before relying on rail.'],
    de: ['Camping Mook zur Vierdaagse', 'Mook liegt an der Maas am Rand des Hügellands. Prüfe Steigungen ebenso wie die Entfernung.', 'Bahnhof Mook-Molenhoek ist nicht von jedem Platz zu Fuß erreichbar. Prüfe aktuelle Maaslijn-Informationen.'],
  }),
  molenhoek: cityCopy('Molenhoek', '/gebied/molenhoek', {
    nl: ['Camping Molenhoek Vierdaagse', 'Molenhoek ligt tussen de regio Nijmegen en Noord-Limburg. Station Mook-Molenhoek maakt fiets én trein het onderzoeken waard.', 'Een normale dienstregeling is geen toezegging voor juli 2027. Houd een fiets als terugvaloptie als je die kunt stallen.'],
    en: ['Camping in Molenhoek for the Four Days Marches', 'Molenhoek sits between the Nijmegen region and northern Limburg. Both bicycle and rail are worth checking.', 'A regular timetable is not a July 2027 guarantee. Keep cycling as a backup if you can store a bike.'],
    de: ['Camping Molenhoek Vierdaagse', 'Molenhoek liegt zwischen Nijmegen und Nordlimburg. Rad und Bahn sind prüfenswert.', 'Ein normaler Fahrplan ist keine Zusage für Juli 2027. Halte das Fahrrad als Alternative bereit.'],
  }),
  heumen: cityCopy('Heumen', '/gebied/heumen', {
    nl: ['Camping Heumen tijdens de Vierdaagse', 'Heumen ligt zuidelijk van Nijmegen bij de Maas en het Maas-Waalkanaal. Maak onderscheid tussen het dorp en andere adressen in de gemeente.', 'Fietsers controleren kanaaloversteken richting Malden of Nijmegen. Vraag op een buitenterrein naar sanitair en maaltijden.'],
    en: ['Camping in Heumen during the Four Days Marches', 'Heumen lies south of Nijmegen near the Maas and the canal. Distinguish the village from other municipal addresses.', 'Cyclists should check canal crossings. Ask rural sites about facilities and meals.'],
    de: ['Camping Heumen zur Vierdaagse', 'Heumen liegt südlich von Nijmegen bei Maas und Kanal. Unterscheide Dorf und andere Gemeindeadressen.', 'Radfahrer sollten Kanalquerungen prüfen. Frage ländliche Plätze nach Sanitär und Mahlzeiten.'],
  }),
  'beek-ubbergen': cityCopy('Beek-Ubbergen', '/gebied/beek-ubbergen', {
    nl: ['Camping Beek-Ubbergen Vierdaagse', 'Beek en Ubbergen liggen aan de voet van de stuwwal, oostelijk van Nijmegen. Een terrein onderaan de helling is anders dan een plek hogerop.', 'Bekijk of je route langs de helling of door lager landschap loopt. Controleer bus, eerste rit en nachtrust.'],
    en: ['Camping in Beek-Ubbergen for the Four Days Marches', 'Beek and Ubbergen lie at the foot of the ridge east of Nijmegen. A low pitch differs from a higher one.', 'Check whether the route follows the ridge or lower ground, plus buses and quiet hours.'],
    de: ['Camping Beek-Ubbergen Vierdaagse', 'Beek und Ubbergen liegen am Fuß des Höhenzugs östlich von Nijmegen. Tiefe und hohe Lagen unterscheiden sich.', 'Prüfe Route, Bus und Nachtruhe.'],
  }),
  'millingen-aan-de-rijn': cityCopy('Millingen aan de Rijn', '/gebied/millingen-aan-de-rijn', {
    nl: ['Camping Millingen aan de Rijn', 'Millingen ligt oostelijk van Nijmegen bij de Rijn. Een langere dijkroute vraagt aandacht voor wind, verlichting en de terugweg.', 'Er is geen regulier reizigerstreinstation. Controleer busverbindingen en vertrouw niet op een veer zonder actuele bevestiging.'],
    en: ['Camping in Millingen aan de Rijn', 'Millingen is east of Nijmegen near the Rhine. Longer dike routes need attention to wind, lighting and the return.', 'There is no regular passenger station. Check buses and do not rely on a ferry without confirmation.'],
    de: ['Camping Millingen aan de Rijn', 'Millingen liegt östlich von Nijmegen am Rhein. Längere Deichwege erfordern Wind, Licht und Rückweg.', 'Es gibt keinen regulären Personenbahnhof. Prüfe Busse und Fähren nur nach Bestätigung.'],
  }),
  elst: cityCopy('Elst', '/gebied/elst', {
    nl: ['Camping Elst tijdens de Vierdaagse', 'Elst ligt tussen Arnhem en Nijmegen en heeft een treinstation. Een camping bij het station is een andere uitvalsbasis dan een terrein aan de rand van het dorp.', 'Controleer de eerste trein, de overstap in Nijmegen en de loop naar de Wedren. Reken fiets of bus naar het station mee.'],
    en: ['Camping in Elst during the Four Days Marches', 'Elst is between Arnhem and Nijmegen and has a railway station. A pitch near the station differs from one on the village edge.', 'Check the first train, the Nijmegen connection and the walk to the Wedren.'],
    de: ['Camping Elst zur Vierdaagse', 'Elst liegt zwischen Arnhem und Nijmegen und hat einen Bahnhof. Bahnhofsnähe unterscheidet sich vom Ortsrand.', 'Prüfe ersten Zug, Anschluss in Nijmegen und Fußweg zur Wedren.'],
  }),
  cuijk: cityCopy('Cuijk', '/gebied/cuijk', {
    nl: ['Camping Cuijk Vierdaagse', 'Cuijk ligt aan de Maas in Noord-Brabant en heeft een station op de Maaslijn. Het is een zoekrichting als de trein naar Nijmegen op jouw starttijd past.', 'Controleer afstand tot het station, de eerste trein en Maaslijnwerkzaamheden. Fietsers bekijken de route langs of over de Maas.'],
    en: ['Camping in Cuijk for the Four Days Marches', 'Cuijk lies beside the Maas and has a Maaslijn station. It can work if the train to Nijmegen fits your start.', 'Check station access, the first train and current works. Cyclists should inspect the Maas route.'],
    de: ['Camping Cuijk Vierdaagse', 'Cuijk liegt an der Maas mit einem Maaslijn-Bahnhof. Das kann passen, wenn der Zug nach Nijmegen zu deiner Startzeit fährt.', 'Prüfe Bahnhofsweg, ersten Zug und Bauarbeiten. Radfahrer sollten die Maasroute prüfen.'],
  }),
  persingen: cityCopy('Persingen', undefined, {
    nl: ['Camping Persingen tijdens de Vierdaagse', 'Persingen is een klein dorp in de Ooijpolder, oostelijk van Nijmegen. Kamperen hier betekent meestal een fiets- of busroute naar de Wedren over de polder of via de stad.', 'Buitengast in Persingen is een gelieerde aanbieder en publiceert zelf informatie over aanmelden. Dat is geen voorkeurspositie en geen bewijs van vrije plaatsen. Vergelijk de route, nachtrust en voorzieningen zoals bij ieder ander terrein.'],
    en: ['Camping in Persingen during the Four Days Marches', 'Persingen is a small village in the Ooijpolder east of Nijmegen. Camping here usually means cycling or taking a bus to the Wedren.', 'Buitengast publishes its own registration information. That is not preferential placement or proof of vacancies. Compare route, quiet hours and facilities as with any site.'],
    de: ['Camping Persingen zur Vierdaagse', 'Persingen ist ein kleines Dorf im Ooijpolder östlich von Nijmegen. Camping bedeutet meist Rad oder Bus zur Wedren.', 'Buitengast veröffentlicht eigene Anmeldeinformationen. Das ist keine bevorzugte Platzierung und kein Nachweis freier Plätze.'],
  }),
};

function cityCopy(
  name: string,
  areaPath: string | undefined,
  text: Record<Locale, [string, string, string]>,
): Record<Locale, CampingCityCopy> {
  return {
    nl: {
      title: text.nl[0],
      description: text.nl[1],
      heading: text.nl[0],
      intro: text.nl[1],
      areaPath,
      sections: [
        { heading: `Kamperen in ${name}`, body: text.nl[2] },
        { heading: 'Wat je vooraf controleert', body: 'Vraag naar sanitair, stroom, nachtrust, late aankomst en de route naar de Wedren. Bevestig prijs en beschikbaarheid rechtstreeks bij de aanbieder. Wij publiceren geen onbevestigde vrije plaatsen.' },
      ],
    },
    en: {
      title: text.en[0],
      description: text.en[1],
      heading: text.en[0],
      intro: text.en[1],
      areaPath,
      sections: [
        { heading: `Camping in ${name}`, body: text.en[2] },
        { heading: 'What to check first', body: 'Ask about facilities, electricity, quiet hours, late arrival and the route to the Wedren. Confirm price and availability directly. We do not publish unconfirmed vacancies.' },
      ],
    },
    de: {
      title: text.de[0],
      description: text.de[1],
      heading: text.de[0],
      intro: text.de[1],
      areaPath,
      sections: [
        { heading: `Camping in ${name}`, body: text.de[2] },
        { heading: 'Was du vorher prüfst', body: 'Frage nach Ausstattung, Strom, Nachtruhe, später Ankunft und dem Weg zur Wedren. Bestätige Preis und Verfügbarkeit direkt. Wir veröffentlichen keine unbestätigten freien Plätze.' },
      ],
    },
  };
}

export function campingCityCopy(citySlug: string, locale: Locale): CampingCityCopy | undefined {
  return copy[citySlug]?.[locale];
}

export function campingCitySlugs(): string[] {
  return Object.keys(copy);
}
