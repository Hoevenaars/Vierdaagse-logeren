# Vierdaagse Logeren

Vierdaagse Logeren ([www.vierdaagselogeren.nl](https://www.vierdaagselogeren.nl)) is een onafhankelijk platform voor overnachten tijdens de Vierdaagse in Nijmegen. Lopers zoeken campings en ander verblijf, vergelijken aanbod en melden een zoekvraag of accommodatie aan. Reservering en betaling lopen rechtstreeks tussen loper en aanbieder. Deze site heeft geen eigen kassa.

De site is drietalig: Nederlands op `/`, Engels op `/en/`, Duits op `/de/`.

## Stack

| Onderdeel | Keuze in deze repo |
| --- | --- |
| Site | Astro 7, statische output, Node `>=22.23.4 <23` |
| Hosting | Vercel-project `vierdaagse-logeren`, Node 22.x |
| Functies | Vercel serverless routes in `api/` |
| Data publieke catalogus | TypeScript-seed `src/data/providers.ts` |
| Aanmeldingen, tracking, admin | Supabase/PostgREST via `VIERDAAGSE_DB_*` |
| Mail | Resend |
| Beheerlogin | GitHub OAuth, alleen host `www.vierdaagselogeren.nl` |
| Content | JSON/TS in `src/data/`; CMS-configuratie in `config.yml` |
| CI | GitHub Actions-job `CI / check` |
| Social | `packages/social-engine`, Studio op `/studio/` |

Prijs- en rankingberekening zit in `packages/pricing-engine` en `packages/ranking-engine`. Die engines zijn deterministisch.

## Architectuur

```text
src/data (content, providers, gebieden)
        ↓
packages/database + pricing-engine + ranking-engine
        ↓
Astro-pagina's (NL/EN/DE) → dist/
        ↓
Vercel (static + api/*)
        ↓
Supabase (aanmeldingen, tracking, admin-guard, social store)
Resend (formulier- en beveiligingsmail)
```

- Publieke pagina's komen uit Astro. Canonical host is `https://www.vierdaagselogeren.nl`.
- `/campings`, detailpagina's en `/vergelijk` lezen `src/data/providers.ts`.
- Formulieren posten naar `api/submit-*.ts`. Notificaties gaan naar `OWNER_EMAIL` en `contact@kopvast.nl`.
- `/admin/` is de eigenaarsinbox voor aanmeldingen en partnercampagnes. Login via `/api/auth` en `/api/callback`.
- `/studio/` is de contentmachine. Live publicatie blijft achter meerdere servervlaggen; standaard staan die uit of op pauze.
- `vercel.json` zet redirects, security headers, cronjobs en `git.deploymentEnabled.dependabot/** = false`.
- Uitgebreidere notities: `docs/architecture.md`, `docs/data-model.md`, `docs/minimal-admin.md`.

Autonome agents staan uit in `src/lib/feature-flags.ts`.

## Omgevingsvariabelen

Alleen namen. Waarden horen in Vercel of een lokaal `.env`-bestand, nooit in git. Voorbeeld zonder secrets: `.env.example`.

### Site, mail en data

| Variabele | Rol |
| --- | --- |
| `RESEND_API_KEY` | Verstuurt formulier- en beveiligingsmail |
| `OWNER_EMAIL` | Eigenaarsinbox voor formuliernotificaties |
| `VIERDAAGSE_DB_URL` | Supabase/PostgREST-URL |
| `VIERDAAGSE_DB_PUBLISHABLE_KEY` | Publieke databasesleutel, server-side gebruikt |
| `VIERDAAGSE_DB_WRITE_KEY` | Schrijfsleutel voor aanmeldingen en tracking |
| `VIERDAAGSE_ADMIN_DB_KEY` | Server-side admintoegang tot aanmeldingen en limieten |
| `VIERDAAGSE_ADMIN_SESSION_KEY` | HMAC-sleutel voor de beheersessie, minimaal 64 tekens |
| `VIERDAAGSE_FORM_LIMIT_MODE` | Leeg/uit, `observe` of `enforce` voor formulierlimieten |
| `OAUTH_GITHUB_CLIENT_ID` | GitHub OAuth voor `/admin/` |
| `OAUTH_GITHUB_CLIENT_SECRET` | GitHub OAuth-geheim |
| `DEEPL_API_KEY` | Alleen de GitHub Action die vertaalconcepten maakt |
| `CRON_SECRET` | Bearer-geheim voor social-crons |

### Social en Studio

| Variabele | Rol |
| --- | --- |
| `SOCIAL_STUDIO_LOCAL` | Lokale Studio zonder productiesessie |
| `SOCIAL_STORE_PATH` | Pad naar lokale Studio-store |
| `SOCIAL_MEDIA_ROOT` | Pad naar lokale mediabestanden |
| `SOCIAL_STORAGE` | `supabase` of `file` |
| `SOCIAL_MCP_TOKEN` | Token voor `/api/social-mcp` |
| `SOCIAL_LIVE_PUBLISH` | Legacy live-vlag; productie hoort uit te blijven tot aparte vrijgave |
| `SOCIAL_UNIFIED_LIVE` | Unified live-publicatie |
| `SOCIAL_PUBLISH_PAUSED` | Publicatiepauze |
| `SOCIAL_STORIES_PAUSED` | Story-pauze |
| `SOCIAL_DASHBOARD_CONTROL` | Dashboardbesturing, alleen productie |
| `SOCIAL_DASHBOARD_LOCKDOWN` | Infrastructuur-noodstop |
| `SOCIAL_UNIFIED_ACCOUNT_ID` | Verwacht Instagram-account |
| `SOCIAL_PUBLICATION_NOT_BEFORE` | Ondergrens voor publicatie |
| `SOCIAL_PUBLISH_MEDIA_KEY` | Ondertekent publicatiemedia |
| `SOCIAL_FACEBOOK_PAGE_ID` | Facebook-pagina voor Stories |
| `SOCIAL_BRAND_ID` | Merkconfig; leeg blijft Vierdaagse Logeren |
| `SOCIAL_SITE_URL` | Optionele site-URL-override |
| `SOCIAL_UTM_CAMPAIGN` | Optionele UTM-campagne |
| `SOCIAL_INSTAGRAM_USERNAME` | Optionele Instagram-gebruikersnaam |
| `SOCIAL_AI_PROVIDER` | Mag niet gezet worden; de optimizer stopt dan |
| `META_UNIFIED_ACCESS_TOKEN` | Meta Unified Login, server-side |
| `META_FACEBOOK_PAGE_ACCESS_TOKEN` | Facebook Page-token |
| `INSTAGRAM_APP_ID` | Instagram-app |
| `INSTAGRAM_APP_SECRET` | Instagram-appgeheim |
| `INSTAGRAM_ACCESS_TOKEN` | Legacy Instagram-token |
| `INSTAGRAM_USER_ID` | Legacy Instagram-gebruiker |
| `INSTAGRAM_CONNECTION_PATH` | Lokaal pad voor Instagram-koppeling |

`SOCIAL_DB_URL`, `SOCIAL_DB_PUBLISHABLE_KEY` en `SOCIAL_DB_ADMIN_KEY` horen bij andere merken van dezelfde social engine. Deze repository gebruikt de `VIERDAAGSE_DB_*`-namen.

Vercel zet zelf `VERCEL` en `VERCEL_ENV`. Tests gebruiken `VIERDAAGSE_AUTH_STORE=memory` en nepwaarden; die horen niet in productie.

## Lokaal installeren

Node 22, zelfde major als Vercel:

```sh
npm ci
npm run dev
```

Dev-server: `http://localhost:4321`.

Achtergrondmodus:

```sh
astro dev --background
astro dev status
astro dev logs
astro dev stop
```

Kopieer `.env.example` naar `.env` als je formulieren, beheer of Studio lokaal wilt raken. Zonder secrets blijven de publieke pagina's werken; schrijfacties naar database of mail doen dat niet.

## Tests

```sh
npm test                 # prijs, ranking, mutation policy
npm run lint             # astro check
npm run typecheck        # astro check
npm run build            # astro build + postbuild-regressietests
npm run test:postbuild   # dezelfde regressietests, zonder opnieuw te bouwen als dist/ er al is
```

`test:seo` heeft een bestaande `dist/` nodig. Daarom draait die set na de build.

GitHub Actions voert op elke pull request en op push naar `main` de job `CI / check` uit: `npm ci`, lint, typecheck, `npm test`, build (inclusief postbuild) en daarna `test:postbuild` nog een keer. Workarounds horen in npm-scripts, niet in `NODE_OPTIONS`.

De bestaande workflow `Rate limiter isolated checks` blijft apart draaien voor de SQL-limiet.

## Deploy via Vercel

Productie volgt `main` van `Hoevenaars/Vierdaagse-logeren`. Vercel bouwt met Node 22.x, `npm run build` en de postbuild-tests. Deze README wijzigt geen Vercel-instellingen.

Preview-deploys ontstaan bij branches en pull requests. Dependabot-branches deployen niet, door `git.deploymentEnabled` in `vercel.json`.

Een merge naar `main` en een productiedeploy gebeuren pas na vrijgave door Nick.

## Rollback

1. Open het Vercel-project `vierdaagse-logeren`.
2. Kies bij Deployments de vorige productie-deploy met status **READY**.
3. Promote die deploy naar Production.
4. Controleer `https://www.vierdaagselogeren.nl/` en of formulieren nog een fout tonen in de Vercel-logs.

Zet de database niet terug als er intussen aanmeldingen zijn. Nieuwe tabellen of kolommen mogen blijven staan als de vorige code ze niet nodig heeft.

Huidige productie-SHA en deploy-id staan in Vercel; noteer ze vóór een rollback. TODO voor Nick: vaste rollback-verantwoordelijke buiten kantooruren.

## Noodprocedure

Eigenaar en eerste aanspreekpunt: Nick Hoevenaars (GitHub `Hoevenaars`). Publiek contact: `contact@vierdaagselogeren.nl`. Formulierkopie: `contact@kopvast.nl`. Beveiligingsmail bij admin-lockout: het adres in `src/lib/admin-login-guard.mjs`.

| Situatie | Wat | Waar |
| --- | --- | --- |
| Site onbereikbaar of foute deploy | Vorige READY-deploy promoten; daarna homepage, `/campings/` en een formulierpagina controleren | Vercel → project `vierdaagse-logeren` → Deployments |
| Formulier komt niet aan | `RESEND_API_KEY`, `OWNER_EMAIL` en Resend-domein controleren; geen echte testmail naar bezoekers | Vercel Environment Variables, Resend-dashboard, inbox `OWNER_EMAIL` |
| Aanmelding niet opgeslagen | `VIERDAAGSE_DB_URL`, publishable/write/admin-sleutels en of de gebruikte migratie live staat | Vercel, Supabase-project dat bij deze site hoort |
| Beheerlogin dicht | Host moet `www.vierdaagselogeren.nl` zijn; lockout eindigt vanzelf of via de rij in `vierdaagse_admin_login_state` | `/admin/`, `docs/minimal-admin.md` |
| Social publiceert ongewenst | Pauze of lockdown: `SOCIAL_PUBLISH_PAUSED`, `SOCIAL_STORIES_PAUSED`, `SOCIAL_DASHBOARD_LOCKDOWN`; daarna Studio bekijken | Vercel env + `/studio/` + `docs/social-machine-control.md` |
| Betaling of reservering | Deze site int geen geld. Verwijs naar de aanbieder. TODO voor Nick: of er een intern escalatiepad is voor introductievergoedingen |

TODO voor Nick: tweede persoon met Vercel-, GitHub- en Supabase-toegang, en welk Supabase-project productie nu gebruikt. `docs/lead-platform-mvp.md` noemt het bestaande Fluweel-project; `docs/architecture.md` zegt dat de fase-0-migratie nog niet op een dedicated Vierdaagse-project staat.

## Migraties

SQL staat in `supabase/migrations/`. Niets daarvan automatisch op productie zetten.

| Bestand | Onderwerp |
| --- | --- |
| `20260912100000_vierdaagse_platform.sql` | Fase-0-platformschema |
| `20261220120000_vierdaagse_provider_growth.sql` | Aanbiedersgroei |
| `20261220190000_vierdaagse_social_engine.sql` | Social engine |
| `20261221200000_vierdaagse_social_studio.sql` | Social Studio |
| `20261224220000_vierdaagse_admin_login_guard.sql` | Admin-loginbewaking |
| `20261227220000_vierdaagse_partner_campaigns.sql` | Partnercampagnes |
| `20261227233000_vierdaagse_kerklicht_campaign_image.sql` | Campagnebeeld |
| `20261228100000_vierdaagse_partner_campaign_hit_result.sql` | Campagneresultaat |
| `20261228221830_vierdaagse_form_limits.sql` | Formulierlimieten |
| `20270101040000_vierdaagse_tracking_attribution.sql` | Tracking en attributie |

Volgorde bij een vrijgegeven migratie: eerst SQL lezen, daarna toepassen op het bedoelde project, rechten controleren, dan pas de code die de nieuwe objecten aanroept. TODO voor Nick: per bestand vastleggen of het al op productie staat.

## Eigenaarschap

| Rol | Wie |
| --- | --- |
| Eigenaar, merge, productie, secrets, migraties | Nick Hoevenaars (`Hoevenaars`) |
| Merkbestanden | Review via `.github/CODEOWNERS` |
| Repo | `Hoevenaars/Vierdaagse-logeren` |
| Live site | [www.vierdaagselogeren.nl](https://www.vierdaagselogeren.nl) |

Wijzigingen gaan via branch en pull request. Deze README wijzigt geen inhoud, prijzen, vormgeving of zichtbaarheid van de repository.

TODO voor Nick: branch protection en verplichte statuscheck `CI / check` op `main` aan of uit laten zetten.

## Documentatie

- `docs/architecture.md`
- `docs/data-model.md`
- `docs/agent-rules.md`
- `docs/minimal-admin.md`
- `docs/social-machine-control.md`
- `packages/social-engine/README.md`
- `LAUNCH_CHECKLIST.md`
- Live site: https://www.vierdaagselogeren.nl
