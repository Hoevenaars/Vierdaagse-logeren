# Social Batch Engine V1.2.2 — testverslag

Datum: 20 december 2026. Branch: `cursor/social-batch-engine-v121-56c9`, PR #20.
Geen merge, geen productiedeploy, geen Meta-koppeling, geen live publicatie, geen productie-cron.

## Opgeloste punten

P0:
1. Goedkeuringslogs ontstaan alleen bij een echte overgang van `pending_review` naar `approved`.
2. De actor komt uit de studiosessie of de lokale studiohost. Een client-actor die daarvan afwijkt wordt geweigerd.
3. Upload eist een expliciete rechtenbevestiging. Zonder bevestiging blijft de foto `unconfirmed` en kan de post niet worden goedgekeurd.
4. Een inhoudelijke wijziging zet de post terug naar review en wist planning en goedgekeurde versie.
5. Wijziging van headline, CTA, foto of template maakt een nieuwe render.
6. `refreshFromSource` haalt de actuele websitebron op, schrijft de nieuwe hash en vraagt hergoedkeuring.
7. Feitencontrole dekt Nederlands, Engels en Duits. Prijs, beschikbaarheid en commerciële claims worden weggelaten of gemarkeerd.
8. Gesimuleerde publicatie eist een geplande post waarvan de goedgekeurde contentversie nog klopt.

P1:
9. `combined` is de standaard in formulier en backend.
10. Planning gebruikt vijf werkdagen per week, één slot per dag, met instelbare 3:2-verdeling.
11. Eén Node-renderpipeline. JPEG, PNG en WebP worden eerst naar een leesbaar beeld omgezet.
12. Koppen lopen over maximaal vier regels. Het officiële logo staat linksboven. Accenten worden naar basisletters gevouwen.
13. Aanbiedersposts gebruiken aanbiedersonderwerpen. Wandelaarsposts gebruiken keuze- en gebiedsonderwerpen.
14. Websitefragmenten blijven hele zinnen. Afgekapte midden-in-de-zin stukken worden niet meer gebruikt.
15. Tests dekken uploadlimiet, rechten, bronvernieuwing, goedkeuringsomzeiling en verouderde publicatie.

## Acceptatie

Input: 25 synthetische foto’s (JPEG, WebP en PNG), 10 eigen teksten, websitecontent, modus combined.
Output: 20 posts.

Visueel gecontroleerd:
- 10 Instagram-renders zijn 1080×1350.
- 10 Facebook-renders zijn 1200×630.
- Logo, kop en CTA blijven binnen het beeld.
- Een blauwe rand in één eerdere render kwam uit de testfoto zelf, door een kleurberekening die boven 255 uitkwam. Een begrensde bronfoto rendert zonder die rand.

Inhoudelijk:
- Captions blijven hele zinnen.
- Eigen notities blijven in de gecombineerde caption als ze passen.
- `volgeboekt` en `goedkoper` komen niet meer in de acceptatiecaptions voor.
- Aanbiedersposts gebruiken de aanbieders-CTA.

## Afwijkingen

- De acceptatiefoto’s zijn gegenereerde kleurverlopen, geen echte eigenaarsfoto’s.
- De visuele rendering is daarna vervangen door Social Visual Engine V2. Zie `docs/social-visual-engine-v2.md`.
- JPEG- en WebP-decodering gebruikt de Node-decoders `jpeg-js` en `sharp`. ffmpeg of Pillow zijn alleen een reserve.
- Als een websitezin plus eigen notitie niet in de Instagram-lengte past, valt de websitezin weg en blijft de eigen notitie staan.
- Er is nog geen echte eigenaarsbatch handmatig goedgekeurd.

## Tests

`npm run test:social`: 17 tests, alle geslaagd.
