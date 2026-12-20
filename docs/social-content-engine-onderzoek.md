# Open-source Social Content Engine — onderzoek

Datum: 20 december 2026 (Europe/Amsterdam).  
Scope: vergelijking van bestaande open-source publicatiesoftware vóór maatwerk. Productie is niet gewijzigd. Er zijn geen externe socialmedia-accounts gekoppeld.

## Advies

**Gedeeltelijk hergebruiken.** VierdaagseLogeren.nl blijft de bron voor content, goedkeuring en merkbestanden. Een bestaande suite wordt geen tweede CMS.

Beste kandidaat als latere publicatiemotor: **BrightBean Studio**. De lokale proof-of-concept heeft concepten, interne goedkeuring, planning, officiële merkassets en gesimuleerde Facebook- en Instagram-publicatie aangetoond. Live Meta-publicatie is niet uitgevoerd.

Nog niet in productie zetten. Eerst: extra always-on hosting, een dunne adapter die alleen allowlist-merkbestanden doorgeeft, en een oplossing voor de REST-planningsblokkade na goedkeuring.

Beperkt maatwerk blijft het alternatief als de extra server en AGPL-onderhoud zwaarder wegen dan een kleine eigen publisher op de officiële Graph API.

## Huidige stack

- Publieke site: Astro op Vercel.
- Data: Supabase-migraties in deze repo; een dedicated Vierdaagse-project is nog niet gekoppeld.
- Merk: Brand Identity V1.0. Logo alleen via `src/lib/brand-assets.mjs`. De contentmachine mag geen logobestanden schrijven.
- Instagram-avatar `brand/exports/final/instagram-512.png` blijft unpublished tot aparte eigenaarsgoedkeuring.

Geen van de onderzochte suites draait als Vercel-serverlessfunctie. Planning vereist een altijd draaiend achtergrondproces.

## Kandidaten

| Kandidaat | Repo | Rol in deze vergelijking |
| --- | --- | --- |
| Postiz | [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app) | Grootste agentic suite |
| BrightBean Studio | [brightbeanxyz/brightbean-studio](https://github.com/brightbeanxyz/brightbean-studio) | Suite met echte goedkeuringsworkflow |
| Mixpost | [inovector/mixpost](https://github.com/inovector/mixpost) | Lite is open source; Instagram zit in Pro |
| pendpost | [pendpost/pendpost](https://github.com/pendpost/pendpost) | Aantoonbaar lichter alternatief |

Wingpost en Relay zijn lichter op papier, maar te jong of zonder bruikbare licentie voor deze keuze. Mixpost Lite is lichter dan Postiz, maar mist Instagram.

## Gewogen score

Schaal 0–10. Gewichten: functionaliteit 30%, kosten 15%, veiligheid 20%, onderhoudbaarheid 20%, uitbreidbaarheid 15%.

| Kandidaat | Functionaliteit | Kosten | Veiligheid | Onderhoud | Uitbreidbaarheid | Gewogen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| BrightBean Studio | 9.0 | 8.0 | 6.5 | 6.5 | 8.5 | **7.8** |
| Mixpost Pro | 8.5 | 6.5 | 7.0 | 7.5 | 7.5 | **7.6** |
| pendpost | 8.0 | 9.0 | 6.0 | 5.0 | 7.5 | **7.1** |
| Postiz | 8.5 | 6.0 | 5.0 | 6.0 | 9.0 | **7.0** |
| Mixpost Lite | 4.0 | 8.5 | 7.0 | 8.0 | 4.0 | **6.1** |

Mixpost Lite scoort laag op functionaliteit omdat Instagram, goedkeuring, API en MCP ontbreken. Voor Vierdaagse is Lite daardoor geen bruikbare publicatiemotor.

## Onderzoek per repository

### Postiz

- Onderhoud: zeer actief. 44.222 sterren. Laatste push 18 december 2026. Release v2.30.0 op 18 december 2026.
- Beveiliging: meerdere recente advisories, waaronder kritieke issues. CVE-2026-19264 (path traversal, CVSS 9.8) zat in versies vóór 2.22.1. December 2026 bracht opnieuw een reeks “security update, upgrade now”-releases. Token-encryptie is opt-in sinds v2.26.0.
- Licentie: AGPL-3.0. Intern commercieel gebruik mag. Wie een gewijzigde versie als netwerkdienst aanbiedt, moet de broncode delen.
- Instagram/Facebook: officiële Graph API, inclusief Instagram standalone.
- Kalender: ja. Goedkeuring: previewlinks en commentaar, geen blokkerende “approved”-status.
- API/MCP: publieke REST API, MCP, CLI, Cursor/ChatGPT-koppelingen.
- Merk: geen koppeling met Brand Identity V1.0. Eigen media library.
- Hosting: niet op Vercel. Postgres, Redis en Temporal. Officiële Compose start 8 containers.
- Geheugen: gepubliceerde idle-meting circa 2.303 MiB voor de volledige stack. Praktische server: 4–8 GB.
- Kosten self-host: VPS circa €15–40 per maand plus beheertijd. Cloud vanaf $29 per maand.
- Multi-merk: organisaties en customer groups.
- Implementatie: hoog. Onderhoud: hoog door stackgrootte en patchfrequentie.

### BrightBean Studio

- Onderhoud: actief. 2.741 sterren. Repo sinds 25 maart 2026. Laatste push 17 december 2026. Geen GitHub-releases; installatie volgt `main`.
- Beveiliging: CVE-2026-149669, stored XSS via media-upload, medium, gepatcht in commit `a2cef5b`. Tokens encrypted. `/media/` is bewust publiek leesbaar omdat Meta de bestanden ophaalt. 2FA staat nog op de roadmap. Standaard `SIGNUP_MODE=open`.
- Licentie: AGPL-3.0. Zelfde commerciële interne gebruiksruimte als Postiz.
- Instagram/Facebook: first-party Graph API v25.0, geen aggregator.
- Kalender: ja. Goedkeuring: `required_internal` en `required_internal_and_client`, met audit trail.
- API/MCP: REST `/api/v1/` en MCP `/api/v1/mcp`. Cursor kan met een workspace-scoped API-sleutel.
- Merk: workspace-logo en media library, geen allowlist zoals `BRAND_ALLOWLIST`.
- Hosting: niet op Vercel. Django + Postgres + worker. Redis is niet nodig. SQLite alleen voor lokaal/klein.
- Geheugen: documentatie mikt op circa 512 MB per webdyno. Lokale PoC: web circa 198 MiB RSS, worker circa 97 MiB RSS.
- Kosten self-host: VPS circa €5–12 per maand. Hosted BrightBean Studio is volgens de leverancier gratis; dat blijft een externe verwerker.
- Multi-merk: organisaties en workspaces.
- Implementatie: middel. Onderhoud: middel, mits `main` wordt vastgezet op een bekende commit.

### Mixpost

- Onderhoud: actief. 4.046 sterren. Lite 3.0.1 op 18 december 2026.
- Beveiliging: CVE-2026-57958 (reflected XSS, medium) en CVE-2026-142330 (OAuth CSRF, low), beide tot en met 2.6.0. Of 3.0.1 beide dichtzet, staat niet als gepatchte versie in de advisory.
- Licentie: Lite is AGPL-3.0 vanaf 3.0; 2.x bleef MIT. Pro/Enterprise zijn commercieel: intern wijzigen mag, doorverkopen niet.
- Instagram: **niet in Lite**. Lite publiceert naar Facebook Pages, X, Mastodon, Bluesky en Pixelfed. Instagram vereist Pro ($299 eenmalig, 1 jaar updates).
- Kalender: ja in Lite. Goedkeuring, API en MCP: alleen Pro.
- Merk: geen Brand Identity V1.0-koppeling.
- Hosting: PHP 8.3, MySQL/MariaDB, Redis, queue worker, cron. Niet op Vercel of Supabase-Postgres.
- Geheugen: PHP `memory_limit` 512M plus MySQL en Redis. Geen eigen idle-meting in deze omgeving.
- Kosten: Lite gratis plus VPS. Pro $299 plus VPS. Cloud met goedkeuring: Business $79 per maand.
- Multi-merk: Pro-workspaces.

### pendpost (lichter alternatief)

- Onderhoud: jong. 40 sterren. MIT. Release 2.16.1 op 13 december 2026. Onderhoud door een klein parttime team.
- Beveiliging: geen CVE. Audit in november 2026 vond tien gaten, gedicht in 2.13.0, waaronder unauthenticated API op non-loopback binds.
- Licentie: MIT. Commercieel intern gebruik is ruim toegestaan.
- Instagram/Facebook: ja, via eigen platform-lanes. Publicatie van Instagram/Facebook gebeurt vanaf het pendpost-proces, niet via native Meta-scheduling.
- Kalender: ja. Goedkeuring: fail-closed, agent mag eigen posts niet goedkeuren.
- API/MCP: MCP-native, Cursor-plugin, REST.
- Merk: `rules.json` voor caption-lint, geen centrale Vierdaagse-allowlist.
- Hosting: één Node 22-proces, lokaal of always-on host. Geen Vercel.
- Geheugen: geen database-server. Exacte RSS niet in deze PoC gemeten.
- Kosten: software €0. Always-on host enkele euro’s per maand, of de optionele cloud.
- Multi-merk: zwakker dan BrightBean-workspaces.
- Risico: te jong als enige productiemotor.

## Publicatiemotor naast VierdaagseLogeren.nl

Gewenste scheiding:

```text
VierdaagseLogeren.nl
  content, goedkeuring, Brand Identity V1.0
        ↓ alleen goedgekeurde posts + allowlist-assets
Publicatiemotor
  planning, retries, officiële Meta Graph API
```

Bevindingen:

- Alle vier de suites willen zelf content, media en kanalen beheren. Geen enkele leest `src/lib/brand-assets.mjs`.
- BrightBean kan als motor dienen via REST/MCP, mits een adapter alleen officiële bestanden uploadt en publicatie pas na goedkeuring toestaat.
- In de PoC blokkeerde de BrightBean REST-service `POST /posts/{id}/schedule` ook ná interne goedkeuring, zolang de workspace `required_internal` stond. De UI-transitie `approved → scheduled` werkte wel. Een adapter moet die UI-regel volgen of de motor patchen.
- Direct inplannen zonder goedkeuring werd terecht geweigerd (HTTP 422).
- Merkbestanden bleven byte-identiek aan de allowlist. Er is geen logo gegenereerd.

## Lokale proof-of-concept

Kandidaat: BrightBean Studio, commit `24eebade404db498e2e12175062e0822801bfb5c`.  
Omgeving: SQLite, Django-devserver, worker, lokale Graph-simulator op `127.0.0.1:8765`.  
Niet gedaan: productie-deploy, Meta-app, OAuth, live Facebook/Instagram.

| Stap | Resultaat |
| --- | --- |
| Concept | Idea “Vierdaagse-week: slaapplek bij Nijmegen” op het Kanban-bord |
| Merkassets | `logo-horizontal.png` en `og-image.png` via `loadContentMachineLogo()` / allowlist; SHA-256 van het logo `9d9d3eb5e3d2f97231fb747922fc7b4a6dd140c8a2a8958281b2769785c569b9` |
| Conceptposts | Facebook- en Instagram-drafts via REST API |
| Goedkeuring | `draft → pending_review → approved`, auditregel “PoC: interne goedkeuring, geen live publicatie.” |
| Planning | Na goedkeuring via de UI-toegestane transitie naar `scheduled` |
| Gesimuleerde publicatie | Facebook `sim-fb-post-1`, Instagram `sim-ig-media-1`. Simulator ontving `/photos`, `/media` en `/media_publish`. Geen verkeer naar `graph.facebook.com` |
| MCP | `tools/list` op `/api/v1/mcp` gaf HTTP 200 |

UI-controle: login, mediabibliotheek, kalender/Sent-lijst en goedkeuringsgeschiedenis waren zichtbaar. Het ideebord toonde de juiste content zonder de app-chroom. De composer van een published post toonde de bijlage niet als tegel, terwijl de Sent-lijst de officiële thumbnails wel toonde. Elke asset stond drie keer in de bibliotheek door herhaalde PoC-uploads.

SQLite gaf één `database is locked` tijdens gelijktijdige publicatie. Productie hoort Postgres te gebruiken.

## Kosten per maand, realistisch

| Optie | Software | Extra infra | Indicatie per maand |
| --- | --- | --- | --- |
| Huidige stack alleen | €0 | Vercel + later dedicated Supabase | bestaande hosting |
| BrightBean self-host | €0 | VPS 1–2 GB | circa €5–12 |
| Postiz self-host | €0 | VPS 4–8 GB | circa €15–40 |
| Mixpost Lite | €0 | VPS + MySQL/Redis | circa €8–15, zonder Instagram |
| Mixpost Pro | $299 eenmalig | zelfde VPS | circa €8–15 plus afschrijving licentie |
| pendpost always-on | €0 | kleine host | circa €4–8 |
| Postiz Cloud | vanaf $29 | geen eigen worker | $29–39 |
| Mixpost Cloud met approvals | $79 | geen eigen worker | $79 |

Meta App Review, een eigen Facebook/Instagram-app en eventuele objectopslag komen daar nog bij. Die kosten zijn onafhankelijk van de gekozen suite.

## Implementatietijd en onderhoud

- BrightBean als motor: extra VPS, vastgezette commit, adapter, Meta-app, backups, AGPL-naleving. Daarna periodieke updates.
- Postiz: zwaarder door Temporal/Elasticsearch en frequente security-releases.
- Mixpost Pro: licentie plus PHP-stack; Lite valt af door Instagram.
- pendpost: snel te starten, hoger productrisico.
- Beperkt maatwerk: kleinste runtime op de bestaande denkwijze (review queue, allowlist), maar Meta-publicatie, retries en tokenopslag moeten zelf worden gebouwd.

## Meerdere merken later

BrightBean-workspaces en Postiz-organisaties ondersteunen extra merken. Mixpost Pro heeft workspaces. pendpost is vooral één project. In alle gevallen blijft per merk een eigen allowlist nodig; VierdaagseLogeren.nl mag niet de enige merkbron in de motor worden.

## Wat nu niet doen

- Geen productie-deploy van een social suite.
- Geen koppeling van Instagram- of Facebook-accounts.
- Geen upload van `instagram-512.png` naar een extern profiel.
- Geen logo genereren of vervangen.
