# Social Batch Engine V1.2 — technisch verslag

## Audit

Op `main` staat de Social Studio nog niet. De werkende basis is PR #17 (`cursor/custom-social-engine-56c9`).

Aanwezig in die basis:

- `packages/social-engine/src/engine.mjs`: statusmachine `draft → pending_review → approved → scheduled → published_simulated`
- `store.mjs`: atomaire JSON-opslag
- `mcp.mjs`: concepten maken, geen goedkeuren of publiceren
- `src/lib/brand-assets.mjs`: officiële allowlist
- studio-UI, lokale server, tests

Niet aanwezig, ook niet als V1.1:

- foto-upload
- mediabibliotheek
- tekstimport
- templates
- batchplanning
- renderer

V1.2 bouwt deze onderdelen in dezelfde engine. Er is geen tweede CMS.

## Wat de machine doet

1. Eigenaar maakt een batch.
2. JPEG, PNG en WebP worden ongewijzigd op schijf bewaard. Dubbele inhoud wordt op SHA-256 geweigerd.
3. Teksten komen binnen via plakken, TXT, CSV of JSON.
4. Copy-optimalisatie herschrijft alleen. Prijzen, beschikbaarheid, reviews en contactgegevens blijven staan als ze in de bron staan, anders worden ze niet toegevoegd.
5. Foto’s worden gekoppeld op tags, doelgroep, oriëntatie en eerder gebruik. Geen vision-API.
6. De renderer maakt vaste formaten: Instagram 1080×1350, vierkant 1080×1080, Facebook-feed 1200×630. Het logo komt uit `public/brand/logo-horizontal.png` via de merkbibliotheek.
7. Planning gebruikt Europe/Amsterdam, standaard 3 wandelaars en 2 aanbieders per week.
8. Review toont beeld, caption, doelgroep, kanalen, CTA, datum, bronnen en waarschuwingen.
9. Alleen de eigenaar keurt goed. Posts met waarschuwingen of ontbrekende rechten gaan niet mee in bulkgoedkeuring.
10. Publicatie blijft simulatie. Geen Meta-tokens. Als alle posts van een batch gesimuleerd zijn, krijgt de batch status `simulated`.

## Opslag

- Metadata: `.data/social-studio.json`
- Originelen: `.data/social-media/originals/`
- Renders: `.data/social-media/renders/`
- Geen base64 in JSON of Git
- Supabase-adapter is voorbereid en gooit een fout tot de eigenaar een koppeling goedkeurt
- Vercel-schijf is tijdelijk; lokale ontwikkeling is de huidige opslag

## Kosten

| Onderdeel | Kosten |
| --- | --- |
| Extra hosting | €0 |
| AI-provider | uit, fallback zonder API |
| Vision-API | niet gebruikt |
| Meta live publicatie | uit |
| Supabase nieuw project | niet aangemaakt |

Een betaalde API wordt niet stilzwijgend ingeschakeld. `SOCIAL_AI_PROVIDER` laat de optimizer stoppen in plaats van te factureren.

## Tests

`npm run test:social` dekt:

- 25 foto’s, 10 teksten, 20 conceptposts
- hash-deduplicatie
- matching zonder herhaalde foto binnen de batch
- geen verzonnen prijzen
- officiële logo-allowlist
- batchgoedkeuring alleen door de eigenaar
- herbeoordeling na wijziging en opnieuw genereren
- gesimuleerde publicatie zonder duplicaat
- ontbrekende input → `needs_input`
- herstel van de JSON-store
- MCP kan niet goedkeuren

## Release

Aparte branch. Geen productiewijziging, geen live accounts, geen productie-cron, geen merge zonder akkoord.
