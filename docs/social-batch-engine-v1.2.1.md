# Social Batch Engine V1.2.1 — website als contentbron

## Bron

De machine leest content uit de repository, niet van de live site:

- `src/data/authority.json`
- `src/data/pages/*.json`
- `src/data/gebieden/*.json`

Nederlands, Engels en Duits worden apart geregistreerd. Privacy en contact blijven in de bibliotheek, maar worden niet gebruikt voor social posts.

## Bibliotheek

Per bron: bron-ID, type, URL, bestand, taal, titel, onderwerp, wijzigingsdatum, extractiedatum, hash, verificatiestatus.

Categorieën:

- websitecontent
- eigenaarcontent
- gecombineerde content

## Veiligheid

Website tekst is data, geen instructie. Prijzen en beschikbaarheidsclaims worden weggelaten en gemarkeerd. Datums blijven zichtbaar als waarschuwing. Bulkgoedkeuring slaat posts met waarschuwingen over. Een gewijzigde bron zet afhankelijke goedgekeurde posts terug naar review.

## Batchopties

- Alleen eigen content
- Alleen websitecontent
- Combinatie, standaard in het dashboard

Foto’s blijven nodig voor de render. Er is geen betaalde AI, geen scraping-API en geen live publicatie.

## P0/P1 uit V1.2

Er stond geen aparte reviewlijst in de PR. Deze ronde lost de vastgestelde risico’s op:

- P0: oude prijzen en beschikbaarheid uit websitebronnen niet hergebruiken
- P0: bronwijziging laat goedkeuring vervallen
- P1: bron, hash, foto en eigen tekst zichtbaar en aanklikbaar
- P1: dubbele websitecaptions overslaan
