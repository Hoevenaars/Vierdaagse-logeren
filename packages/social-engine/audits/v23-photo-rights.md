# Spoedaudit fotorechten — Social Batch Engine V2.3

Batch: `4c16a56d-0bc1-46af-8ede-1c200e7d61cc`  
Peildatum: 20 december 2026  
Doel: vaststellen of iedere foto aantoonbaar commercieel gebruikt mag worden op Instagram en Facebook.

Niets is verwijderd, goedgekeurd, ingepland of gepubliceerd.

Een bestand in de repository, een upload door de eigenaar, een vinkje `rightsConfirmed`, of gebruik op de website is geen bewijs van commercieel publicatierecht.

## Uitkomst

| Status | Aantal posts | Betekenis voor deze batch |
| --- | ---: | --- |
| verified | 3 | CC0, bestand komt overeen met de Commons-bron, geen herkenbare personen, geen verplichte naamsvermelding |
| review_required | 14 | Bron en licentie zijn teruggevonden, maar publicatievoorwaarden zijn nog niet vervuld |
| blocked | 3 | Het gebruikte bestand is niet het bestand waarvan de licentie is vastgelegd |

Geen van de twintig posts is vrijgegeven voor goedkeuring, planning of publicatie zolang de rechtenstatus in de engine niet `verified` is. De drie CC0-foto’s zijn in dit rapport auteursrechtelijk als verified beoordeeld; de batch zelf heeft die vastlegging nog niet.

## Methode

1. Per post het gebruikte bestand uit het V2.3-rapport genomen.
2. De eerder vastgelegde Commons-pagina opnieuw opgevraagd via de Wikimedia Commons API.
3. Licentie, maker, bron-URL en verplichting tot naamsvermelding overgenomen uit die paginametadata.
4. Het lokale bestand vergeleken met het Commons-origineel of de Commons-thumbnail. SHA-1 komt alleen overeen als het origineel ongewijzigd is bewaard. Verkleinde downloads zijn visueel vergeleken.
5. Captions gecontroleerd op naamsvermelding. Geen enkele caption noemt maker, bron of licentie.
6. Foto’s bekeken op herkenbare personen, hotel- of evenementnamen en andere zichtbare merken.
7. Websitebeelden in `public/images/` apart beoordeeld. Die zaten niet in deze batch van twintig.

## Overzicht van de twintig posts

| Post | Bestand | Vastgelegde bron | Licentie | Identiteit | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | extra-08.jpg | [Chur hotelroom 2026](https://commons.wikimedia.org/wiki/File:Chur_hotelroom_2026.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 2 | stay-07.jpg | [Tent Sulayr trail](https://commons.wikimedia.org/wiki/File:Tent_camping_along_the_Sulayr_trail_in_La_Taha,_Sierra_Nevada_National_Park_(DSCF5147).jpg) | CC BY 4.0 | komt overeen | review_required |
| 3 | extra-01.jpg | [Hotel Belvoir Nijmegen](https://commons.wikimedia.org/wiki/File:Hotel_Belvoir_Nijmegen._Residence_of_Nina_Simone_between_1988_and_1991._Graadt_van_Roggenstraat.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 4 | stay-05.jpg | [Bed in hotel room 2](https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_2.jpg) | CC0 | komt overeen | verified |
| 5 | provider-01.jpg | [Sanadome](https://commons.wikimedia.org/wiki/File:Sanadome.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 6 | extra-04.jpg | [Van der Valk Nijmegen-Lent 2024](https://commons.wikimedia.org/wiki/File:Van_der_Valk_Hotel_Nijmegen-Lent,_Hertog_Eduardplein_4,_Nijmegen_(2024).jpg) | CC BY-SA 4.0 | SHA-1 gelijk | review_required |
| 7 | walker-01.jpg | [20190716Vierdaagse01](https://commons.wikimedia.org/wiki/File:20190716Vierdaagse01.jpg) | CC BY-SA 4.0 | SHA-1 gelijk | review_required |
| 8 | extra-02.jpg | [Skyline Nijmegen](https://commons.wikimedia.org/wiki/File:Skyline_Nijmegen._Gelderland._Netherlands.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 9 | walker-04.jpg | vastgelegd als [20190716Vierdaagse03](https://commons.wikimedia.org/wiki/File:20190716Vierdaagse03.jpg) | vastgelegd als CC BY-SA 4.0 | komt niet overeen | blocked |
| 10 | stay-03.jpg | [Hotelkamer Groene Afslag](https://commons.wikimedia.org/wiki/File:Hotelkamer,_in_de_Groene_Afslag.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 11 | extra-06.jpg | [Riverscape skyline Nijmegen](https://commons.wikimedia.org/wiki/File:Riverscape_with_the_skyline_of_Nijmegen.jpg) | CC0 | komt overeen | verified |
| 12 | info-01.jpg | [Waalbrug Nijmegen](https://commons.wikimedia.org/wiki/File:Waalbrug,_Nijmegen.jpg) | CC BY-SA 3.0 nl | komt overeen | review_required |
| 13 | stay-04.jpg | [Hotelkamer hotel des Indes](https://commons.wikimedia.org/wiki/File:Hotelkamer_hotel_des_indes.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 14 | provider-02.jpg | vastgelegd als [Van der Valk Nijmegen-Lent](https://commons.wikimedia.org/wiki/File:Van_der_Valk_Hotel_Nijmegen-Lent,_Hertog_Eduardplein_4,_Nijmegen.jpg) | vastgelegd als CC BY-SA 4.0 | komt niet overeen | blocked |
| 15 | extra-03.jpg | [Hotel Credible street art](https://commons.wikimedia.org/wiki/File:Street_art_Hotel_Credible,_Hertogstraat-Kelfkensbos,_Nijmegen.jpg) | CC BY-SA 4.0 | SHA-1 gelijk | review_required |
| 16 | stay-02.jpg | [Kruisherenhotel hotelkamer 5](https://commons.wikimedia.org/wiki/File:2017_Kruisherenhotel,_Renaissancehuis,_hotelkamer_5.jpg) | CC BY-SA 4.0 | SHA-1 gelijk | review_required |
| 17 | walker-03.jpg | vastgelegd als [Vierdaagse 2019-1](https://commons.wikimedia.org/wiki/File:Vierdaagse_2019-1.jpg) | vastgelegd als CC BY-SA 4.0 | komt niet overeen | blocked |
| 18 | info-04.jpg | [Via Gladiola 2019](https://commons.wikimedia.org/wiki/File:Aankomst_deelnemers_van_de_Vierdaagse_Nijmegen_2019_op_de_Sint_Anna_straat_St_Annastraat_Via_Gladiola.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 19 | provider-04.jpg | [Leonardo Royal Hotel Frankfurt room](https://commons.wikimedia.org/wiki/File:Leonardo_Royal_Hotel_Frankfurt_room.jpg) | CC BY-SA 4.0 | komt overeen | review_required |
| 20 | stay-06.jpg | [Bed in hotel room 4](https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_4.jpg) | CC0 | komt overeen | verified |

## Foto’s

### extra-08.jpg — post 1 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Chur_hotelroom_2026.jpg
- Maker: Smiley.toerist, eigen werk
- Licentie: CC BY-SA 4.0, commercieel gebruik en bewerking toegestaan
- Naamsvermelding: verplicht. Titel, maker, bron en licentie ontbreken in de post
- Personen: geen
- Bewijs: Commons API, 20 december 2026; lokaal bestand visueel gelijk aan de Commons-thumbnail
- Risico: ShareAlike op een bewerkte social graphic met logo en tekst is niet uitgewerkt
- Vervolg: naamsvermelding toevoegen en ShareAlike-keuze vastleggen, of de foto vervangen door eigen beeld

### stay-07.jpg — post 2 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Tent_camping_along_the_Sulayr_trail_in_La_Taha,_Sierra_Nevada_National_Park_(DSCF5147).jpg
- Maker: Trougnouf (Benoit Brummer)
- Licentie: CC BY 4.0, commercieel gebruik en bewerking toegestaan
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst met de Commons-thumbnail
- Risico: tentmerk Naturehike is zichtbaar. De foto toont Spanje, terwijl de post over campings rond de Vierdaagse gaat
- Vervolg: naamsvermelding toevoegen en beoordelen of het zichtbare merk in een advertentie aanvaardbaar is

### extra-01.jpg — post 3 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Hotel_Belvoir_Nijmegen._Residence_of_Nina_Simone_between_1988_and_1991._Graadt_van_Roggenstraat.jpg
- Maker: Roger Veringemeier volgens de Commons-pagina. De gebruikerslink wijst naar BabiBandung
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen herkenbare personen
- Bewijs: Commons API; visuele overeenkomst
- Risico: de hotelnaam Belvoir staat groot in beeld. Gebruik in een advertentie kan samenwerking suggereren
- Vervolg: naamsvermelding, ShareAlike en toestemming of aanvaardbaarheid van de zichtbare hotelnaam vastleggen

### stay-05.jpg — post 4 — verified

- Bron: https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_2.jpg
- Maker: Kurt Kaiser
- Licentie: CC0. Commercieel gebruik en bewerking toegestaan. Naamsvermelding niet verplicht
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst met de Commons-thumbnail
- Risico: CC0 steunt op de verklaring van de uploader. De kamer is niet herkenbaar als een specifieke Nijmeegse accommodatie
- Vervolg: de rechtenvastlegging in de engine zetten voordat deze post goedgekeurd kan worden. Niet suggereren dat dit een aangesloten kamer is

### provider-01.jpg — post 5 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Sanadome.jpg
- Maker: Agora
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen herkenbare personen
- Bewijs: Commons API; visuele overeenkomst
- Risico: Sanadome is een herkenbare Nijmeegse accommodatie. De post roept aanbieders op zich aan te melden
- Vervolg: naamsvermelding, ShareAlike en de vraag of deze accommodatie zo in een wervingspost mag

### extra-04.jpg — post 6 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Van_der_Valk_Hotel_Nijmegen-Lent,_Hertog_Eduardplein_4,_Nijmegen_(2024).jpg
- Maker: FakirNL
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: lokaal SHA-1 `aaf0919b1dc947365fd7172e3b273becebaf9653` is gelijk aan het Commons-origineel
- Risico: hotelnaam en merk zijn leesbaar
- Vervolg: naamsvermelding, ShareAlike en merkgebruik beoordelen

### walker-01.jpg — post 7 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:20190716Vierdaagse01.jpg
- Maker: Dick Bos
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: meerdere herkenbare gezichten op de voorgrond
- Bewijs: lokaal SHA-1 `08b8fee8dcdf917a14224e8e401b24b5bf4a16aa` is gelijk aan het Commons-origineel
- Risico: de fotografielicentie regelt geen portretrecht. Commercieel gebruik van herkenbare wandelaars vraagt een aparte beoordeling
- Vervolg: portretrecht beoordelen of de foto vervangen. Daarna pas naamsvermelding en ShareAlike

### extra-02.jpg — post 8 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Skyline_Nijmegen._Gelderland._Netherlands.jpg
- Maker: Roger Veringmeier. De gebruikerslink wijst naar Orange2000
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: één kleine figuur op afstand, niet als portret beoordeeld
- Bewijs: Commons API; visuele overeenkomst
- Vervolg: naamsvermelding en ShareAlike vastleggen

### walker-04.jpg — post 9 — blocked

- Vastgelegde bron: https://commons.wikimedia.org/wiki/File:20190716Vierdaagse03.jpg
- Vastgelegde maker en licentie: Dick Bos, CC BY-SA 4.0
- Werkelijk bestand: wandelaars van achteren, met een herkenbare persoon in een rolstoel. Commons toont een ander beeld: een kind dat naar wandelaars kijkt
- Afmetingen: lokaal 3235×2022, Commons-origineel 3287×2267
- Markering: `rights_unverified`
- Personen: ja, in het werkelijk gebruikte bestand
- Vervolg: niet gebruiken. Eerst de echte herkomst achterhalen of de foto vervangen

### stay-03.jpg — post 10 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Hotelkamer,_in_de_Groene_Afslag.jpg
- Maker: Mschapink
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst
- Vervolg: naamsvermelding en ShareAlike

### extra-06.jpg — post 11 — verified

- Bron: https://commons.wikimedia.org/wiki/File:Riverscape_with_the_skyline_of_Nijmegen.jpg
- Maker: Cultureel Gelderland
- Licentie: CC0. Commercieel gebruik en bewerking toegestaan. Naamsvermelding niet verplicht
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst
- Risico: CC0 steunt op de verklaring van de uploader
- Vervolg: rechtenvastlegging in de engine zetten vóór goedkeuring

### info-01.jpg — post 12 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Waalbrug,_Nijmegen.jpg
- Maker: Peertje55
- Licentie: CC BY-SA 3.0 nl
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen herkenbare personen
- Bewijs: Commons API; visuele overeenkomst
- Vervolg: naamsvermelding en ShareAlike

### stay-04.jpg — post 13 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Hotelkamer_hotel_des_indes.jpg
- Maker: Ellywa
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst
- Risico: de kamer hoort bij Hotel Des Indes, niet bij een Vierdaagseverblijf
- Vervolg: naamsvermelding, ShareAlike en geen suggestie dat dit een aangesloten kamer is

### provider-02.jpg — post 14 — blocked

- Vastgelegde bron: https://commons.wikimedia.org/wiki/File:Van_der_Valk_Hotel_Nijmegen-Lent,_Hertog_Eduardplein_4,_Nijmegen.jpg
- Vastgelegde maker en licentie: FakirNL, CC BY-SA 4.0
- Werkelijk bestand: een hotelkamer. Commons toont de Van der Valk-toren
- Afmetingen: lokaal 3840×2563, Commons-origineel 2087×3514
- Markering: `rights_unverified`
- Vervolg: niet gebruiken. Eerst de echte herkomst achterhalen of de foto vervangen

### extra-03.jpg — post 15 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Street_art_Hotel_Credible,_Hertogstraat-Kelfkensbos,_Nijmegen.jpg
- Maker: FakirNL
- Licentie: CC BY-SA 4.0 voor de foto
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: lokaal SHA-1 `223da84c094780ccec55d38a4e4b678480a39a61` is gelijk aan het Commons-origineel
- Risico: hotelnaam en muurschildering zijn zichtbaar. De fotolicentie dekt niet automatisch aparte rechten op het kunstwerk
- Vervolg: naamsvermelding, ShareAlike en rechten op de afgebeelde muurschildering beoordelen

### stay-02.jpg — post 16 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:2017_Kruisherenhotel,_Renaissancehuis,_hotelkamer_5.jpg
- Maker: Kleon3
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: lokaal SHA-1 `039fe49bc8c8b8041c95dee01f7d7f8d52661147` is gelijk aan het Commons-origineel
- Vervolg: naamsvermelding en ShareAlike. Niet suggereren dat dit een aangesloten kamer is

### walker-03.jpg — post 17 — blocked

- Vastgelegde bron: https://commons.wikimedia.org/wiki/File:Vierdaagse_2019-1.jpg
- Vastgelegde maker en licentie: Defensie, CC BY-SA 4.0
- Werkelijk bestand: wandelaars bij een wegwijzer, met herkenbare gezichten. Commons toont een ander beeld: een militair, een kind en een vrouw met bloemen
- Afmetingen: lokaal 3528×2235, Commons-origineel 3000×2000
- Markering: `rights_unverified`
- Vervolg: niet gebruiken. Eerst de echte herkomst achterhalen of de foto vervangen

### info-04.jpg — post 18 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Aankomst_deelnemers_van_de_Vierdaagse_Nijmegen_2019_op_de_Sint_Anna_straat_St_Annastraat_Via_Gladiola.jpg
- Maker: Roger Veringmeier. De gebruikerslink wijst naar BabiBandung
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: meerdere herkenbare gezichten, ook van toeschouwers
- Bewijs: Commons API; visuele overeenkomst
- Risico: portretrecht staat los van de fotografielicentie
- Vervolg: portretrecht beoordelen of de foto vervangen

### provider-04.jpg — post 19 — review_required

- Bron: https://commons.wikimedia.org/wiki/File:Leonardo_Royal_Hotel_Frankfurt_room.jpg
- Maker: Sdkb
- Licentie: CC BY-SA 4.0
- Naamsvermelding: verplicht en niet aanwezig
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst
- Risico: de kamer staat in Frankfurt, niet in Nijmegen
- Vervolg: naamsvermelding en ShareAlike. Niet suggereren dat dit een aangesloten kamer is

### stay-06.jpg — post 20 — verified

- Bron: https://commons.wikimedia.org/wiki/File:Bed_in_hotel_room_4.jpg
- Maker: Kurt Kaiser
- Licentie: CC0. Commercieel gebruik en bewerking toegestaan. Naamsvermelding niet verplicht
- Personen: geen
- Bewijs: Commons API; visuele overeenkomst
- Vervolg: rechtenvastlegging in de engine zetten vóór goedkeuring

## Websitebeelden

Deze bestanden zaten niet in de batch van twintig. Gebruik op de website bewijst geen socialmedierecht.

| Bestand | Herkomst in de repository | Status | Reden |
| --- | --- | --- | --- |
| `public/images/zevenheuvelenweg.webp` | geüpload in commit `02c6bc1` op 3 december 2026, 20:02 Europe/Amsterdam. Geen fotograaf, bron-URL of licentie | blocked, `rights_unverified` | `public/images/README.md` zegt dat commercieel gebruik eerst bevestigd moet worden. Er staan veel herkenbare gezichten op |
| `public/images/4daagse-2027.webp` | zelfde upload, geen toestemmingsbewijs | blocked, `rights_unverified` | Het is het evenementlogo. De README verwijst naar toestemming van Stichting DE 4DAAGSE. Die toestemming is niet vastgelegd |
| `public/og-image.png` | eigen woordmerk van VierdaagseLogeren.nl | geen batchfoto | Dit is het eigen logo, geen foto van derden |

## Engine

Vóór deze audit zette een aangevinkt vakje `rightsConfirmed` de status op `cleared`, en dat was genoeg voor goedkeuring.

Nu geldt:

- upload of aanvinken zet `rightsAudit.flag` op `rights_unverified`
- goedkeuren, inplannen en publiceren eisen `rightsAudit.status === verified`
- verified eist bron, rechthebbende, licentie, bewijs, bestandsidentiteit, commercieel gebruik en bewerking
- als naamsvermelding verplicht is, moet die als voldaan zijn vastgelegd
- als er herkenbare personen zijn, moet portretrecht als vrijgegeven zijn vastgelegd
- `review_required` en `blocked` blijven geblokkeerd

De drie CC0-foto’s zijn in dit rapport verified, maar nog niet in de batchstatus gezet. Ze blijven daardoor geblokkeerd tot de eigenaar die vastlegging doet.

## Voorgestelde vervolgstappen

1. Posts 9, 14 en 17 niet gebruiken.
2. Voor de veertien review-posts eerst naamsvermelding en, bij BY-SA, de ShareAlike-keuze vastleggen.
3. Posts 7 en 18 niet publiceren zonder portretrechtbeoordeling.
4. Websitefoto en evenementlogo niet op Instagram of Facebook zetten zonder apart toestemmingsbewijs.
5. Niets uit deze batch goedkeuren, inplannen of publiceren tot de rechtenstatus per foto `verified` is.
