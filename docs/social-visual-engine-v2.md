# Social Visual Engine V2.2

Datum: 20 december 2026. Branch: `cursor/visual-engine-v2-previews-56c9`, PR #21.
De eigenaar heeft de vier V2.2-previews visueel goedgekeurd. Cinematic en Editorial zijn daarmee de officiële Social Visual Templates V2.2.
Geen merge, geen productiedeploy, geen Meta-koppeling, geen live publicatie, geen productie-cron.

## Waarom

De eerdere batchrenders gebruikten een 5×7-bitmaplettertype, vlakke kleurvlakken en te weinig echte fotografie. Dat is vervangen door een deterministische Sharp-engine.

## Architectuur

- Productierenders lopen alleen via `packages/social-engine/src/visual-engine.mjs`.
- JPEG, PNG en WebP worden door Sharp gelezen, inclusief EXIF-rotatie.
- Koppen gebruiken `Fredoka SemiBold`. Ondersteunende tekst en CTA gebruiken `Inter`.
- Nederlandse, Engelse en Duitse tekens komen uit de gebundelde OFL-fonts in `packages/social-engine/fonts/`.
- Het logo komt uitsluitend uit `src/lib/brand-assets.mjs` (`/brand/logo-horizontal.png`).
- Kleuren blijven de bestaande merktokens: `#04342c`, `#0f6e56`, `#f5efe1`, `#ef9f27`.
- Mislukt de render of de kwaliteitscontrole, dan krijgt de post status `failed`. Goedkeuren en plannen blijven geblokkeerd tot een geslaagde herrender.

## Templates

- **Cinematic (primair):** voor wandelaars en accommodatieaanbieders. Fotografie over het hele vlak, subtiele groene gradient, compacte headline, oranje CTA-knop.
- **Editorial (secundair):** voor informatieve en educatieve posts. Fotografie met een zandkleurig tekstpaneel, dezelfde marges, headline en CTA-knop.
- V2.2 vergroot headline, CTA en logo ten opzichte van V2.1, met de headline als dominante tekst.
- De batch-engine plant eerst doelgroep, pijler en onderwerp. Daarna volgen bronzin, headline, caption, een relevante foto en het template. Cinematic hoort bij inspirerende en commerciële posts. Editorial hoort bij tips en uitleg. Een post zonder passende foto krijgt status `needs_media` en komt niet in review. Headlines, CTA’s en recente posts worden deterministisch op herhaling gecontroleerd.
- Op de afbeelding staan alleen headline en CTA. Aanvullende informatie blijft in de caption.

Per formaat is de compositie anders:

- Instagram portret: 1080×1350
- Instagram vierkant: 1080×1080
- Facebook: 1200×630

Op de afbeelding staan maximaal één kop, één korte toelichting en één CTA. De volledige caption blijft in de posttekst.

## Fotocontrole

Voor rendering controleert de engine of het bestand bestaat, JPEG/PNG/WebP is, minstens 1000 px aan de korte zijde heeft, rechten bevestigd zijn, en of de uitsnede niet te sterk vergroot. `focusX` en `focusY` sturen het focuspunt.

## Visual Quality Gate

Per post worden vastgelegd: formaat, contrast, logoscore, fotovariantie, uitsnede en fouten. De gate eist onder meer WCAG-contrast van minstens 4,5, een herkenbaar officieel logo, zichtbare fotografie en tekst binnen de veilige marge.

## Acceptatie

Twaalf voorbeelden met CC-foto’s van Wikimedia Commons:

| # | Onderwerp | Formaat | Bron |
| --- | --- | --- | --- |
| 01 | Wandelaars, portret | 1080×1350 | [20190716Vierdaagse01.jpg](https://commons.wikimedia.org/wiki/File:20190716Vierdaagse01.jpg), Dick Bos, CC BY-SA 4.0 |
| 02 | Wandelaars, vierkant | 1080×1080 | [20190716Nijmegen vierdaagse,1.jpg](https://commons.wikimedia.org/wiki/File:20190716Nijmegen_vierdaagse,1.jpg), WeeJeeVee, CC BY-SA 4.0 |
| 03 | Wandelaars, Facebook | 1200×630 | [Vierdaagse 2019-1.jpg](https://commons.wikimedia.org/wiki/File:Vierdaagse_2019-1.jpg), Defensie, CC BY-SA 4.0 |
| 04 | Wandelaars, lange kop | 1080×1350 | [20190716Vierdaagse03.jpg](https://commons.wikimedia.org/wiki/File:20190716Vierdaagse03.jpg), Dick Bos, CC BY-SA 4.0 |
| 05 | Aanbieder, hotelkamer | 1080×1350 | [Leonardo Royal Hotel Frankfurt room.jpg](https://commons.wikimedia.org/wiki/File:Leonardo_Royal_Hotel_Frankfurt_room.jpg), Sdkb, CC BY-SA 4.0 |
| 06 | Aanbieder, Facebook | 1200×630 | [Sanadome.jpg](https://commons.wikimedia.org/wiki/File:Sanadome.jpg), Agora, CC BY-SA 4.0 |
| 07 | Aanbieder, vierkant | 1080×1080 | [Modern hotel room…](https://commons.wikimedia.org/wiki/File:Modern_hotel_room_with_large_window_and_stylish_furnishings_near_a_city_center_during_daytime.jpg), Shixart1985, CC BY 2.0 |
| 08 | Aanbieder, ontbijt | 1080×1350 | [Breakfast at the Hyatt Place New York Chelsea.jpg](https://commons.wikimedia.org/wiki/File:Breakfast_at_the_Hyatt_Place_New_York_Chelsea.jpg), Sdkb, CC BY-SA 4.0 |
| 09 | Info, Waalbrug | 1080×1350 | [Waalbrug, Nijmegen.jpg](https://commons.wikimedia.org/wiki/File:Waalbrug,_Nijmegen.jpg), Peertje55, CC BY-SA 3.0 nl |
| 10 | Info, Heumensoord | 1080×1080 | [Kamp Heumensoord…](https://commons.wikimedia.org/wiki/File:Kamp_Heumensoord._Nijmeegse_Vierdaagse_2024_Ingang._Nijmegen._Provincie_Gelderland.jpg), Roger Veringmeier, CC BY 4.0 |
| 11 | Info, Pontonbrug, Duits | 1200×630 | [Cuijk Pontonbrug…](https://commons.wikimedia.org/wiki/File:Cuijk_Nijmeegse_Vierdaagse_Pontonbrug_Maas_Noord_Brabant.jpg), Roger Veringmeier, CC BY 4.0 |
| 12 | Info, intocht | 1080×1350 | [Via Gladiola 2019](https://commons.wikimedia.org/wiki/File:Aankomst_deelnemers_van_de_Vierdaagse_Nijmegen_2019_op_de_Sint_Anna_straat_St_Annastraat_Via_Gladiola.jpg), CC BY-SA 4.0 |

Deze foto’s zijn alleen acceptatiemateriaal. Productieposts gebruiken foto’s van de eigenaar.

Opnieuw renderen:

```sh
node scripts/social-visual-acceptance.mjs /tmp/vl-accept
```

## Tests

`npm run test:social` dekt de drie formaten, NL/EN/DE-tekens, templatekeuze, focuspunt en de blokkade van goedkeuring na een mislukte visual gate.

Testbatch opnieuw maken:

```sh
node scripts/social-v22-batch.mjs /tmp/vl-batch-photos /tmp/vl-batch-v22
```

De testbatch blijft in review. Voorgestelde data zijn geen goedkeuring en geen publicatie.
