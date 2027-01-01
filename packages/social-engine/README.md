# Social engine

Herbruikbare publicatiemotor voor Instagram en Facebook. Vierdaagse Logeren is de eerste configuratie en blijft in deze repository de productiemerk: zelfde Studio-dashboard, zelfde tabellen, zelfde noodstoppen.

## Wat een nieuw merk nodig heeft

1. Neem `packages/social-engine` op in de eigen repository, zonder de Vierdaagse-site te forken. Aanbevolen volgorde:
   - git-submodule of gevendorde kopie van `packages/social-engine` op een vastgezette commit
   - later: hetzelfde pakket als `@kopvast/social-engine` vanuit een eigen package-repo of registry
   Importeer `src/index.mjs` of de losse modules (`brand-config`, `utm`, `machine-settings`, `rights`, publishers).

2. Kies een merk-ID uit `src/brand-config.mjs`, of registreer in de eigen repo een config met `registerBrandConfig()`:
   - merknaam, canonieke site-URL en eigen hosts
   - locales en tijdzone
   - Instagram en Facebook **apart** aan/uit (`enabled`, `feed`, `stories`)
   - contentbron, template-tokens
   - eigen tabelprefix of database-envnamen
   - UTM-campagne
   - Studio-dashboard: settings-ID en standaardinstellingen
3. Zet `SOCIAL_BRAND_ID` op dat merk. Zonder deze variabele blijft deze repository Vierdaagse Logeren.
4. Gebruik een **eigen** database. Deel geen productietabellen of sleutels tussen merken.
5. Maak de studio- en mediatabellen aan met het prefix uit de config. Deze stap is additief en wordt **niet** automatisch uitgevoerd. Wijzig bestaande Vierdaagse-tabellen niet.

## Omgevingsvariabelen (namen, geen waarden)

Gedeelde schakelaars, zelfde betekenis als nu:

- `SOCIAL_BRAND_ID` — leeg of `vierdaagse-logeren` in deze repository
- `SOCIAL_SITE_URL` — optionele override van de canonieke basis-URL
- `SOCIAL_UTM_CAMPAIGN` — optionele campagnenaam
- `SOCIAL_INSTAGRAM_USERNAME` — optionele override van het Instagram-account
- `SOCIAL_DASHBOARD_CONTROL`
- `SOCIAL_DASHBOARD_LOCKDOWN`
- `SOCIAL_PUBLISH_PAUSED`
- `SOCIAL_STORIES_PAUSED`
- `SOCIAL_LIVE_PUBLISH`
- `SOCIAL_UNIFIED_LIVE`
- `SOCIAL_PUBLISH_MEDIA_KEY`
- `SOCIAL_UNIFIED_ACCOUNT_ID`
- `SOCIAL_PUBLICATION_NOT_BEFORE`
- `SOCIAL_FACEBOOK_PAGE_ID`
- `META_UNIFIED_ACCESS_TOKEN`
- `META_FACEBOOK_PAGE_ACCESS_TOKEN`
- `CRON_SECRET`

Vierdaagse-opslag blijft:

- `VIERDAAGSE_DB_URL`
- `VIERDAAGSE_DB_PUBLISHABLE_KEY`
- `VIERDAAGSE_ADMIN_DB_KEY`

Nieuwe merken gebruiken standaard:

- `SOCIAL_DB_URL`
- `SOCIAL_DB_PUBLISHABLE_KEY`
- `SOCIAL_DB_ADMIN_KEY`

## Studio-dashboard

Elk merk krijgt dezelfde Studio-schakelaar en instellingen: uit / handmatig / automatisch, pauze, frequentie, dagen, tijdstip, doelgroepmix, horizon, bronmodus en taal.

- Ontbrekende of ongeldige instellingen vallen terug op **uit**.
- Nieuwe merken starten op **uit**. De eigenaar zet eerst handmatig aan, publiceert één testpost, en pas daarna eventueel automatisch.
- Vierdaagse Logeren blijft werken zoals nu: de bestaande dashboardrij `instagram:machine-settings:v1` blijft leidend. Deze wijziging zet de machine niet uit en niet aan.
- Pauzeren in Studio zet de modus op uit. `SOCIAL_DASHBOARD_LOCKDOWN=1` is de infrastructuur-noodstop. `SOCIAL_PUBLISH_PAUSED` en `SOCIAL_STORIES_PAUSED` houden hun huidige betekenis.

## Activeren

1. Preview mag niet publiceren.
2. Controleer account-ID, rechten, voorraad en Studio-status.
3. Zet productiesecrets. Houd live-vlaggen uit tot aparte toestemming.
4. Laat de eigenaar de Studio-modus bewust aanzetten.
5. Publiceer eerst één handmatige testpost.

## Noodstop

- Studio: pauze / modus uit.
- `SOCIAL_PUBLISH_PAUSED=1` stopt live Unified-publicatie volgens de bestaande poort.
- `SOCIAL_STORIES_PAUSED=1` stopt alleen Stories.
- `SOCIAL_DASHBOARD_LOCKDOWN=1` sluit de dashboardinfrastructuur.
- Een al verzonden Meta-publicatie kan niet worden teruggedraaid. Onzekere publicaties nooit blind opnieuw posten.

## UTM

Elke first-party link die de motor vastlegt krijgt:

- `utm_source` = `instagram` of `facebook`
- `utm_medium` = `social`
- `utm_campaign` = merk/campagneconfig
- `utm_content` = post-, story- of bio-ID

Links naar andere domeinen blijven ongewijzigd. Canonieke paden blijven intact. De getagde landings-, bio- en story-URL gaan naar de publicatiehistorie. Vierdaagse-captions blijven zonder publieke URL, zoals de huidige redactieregel eist.

## Wat deze eerste stap nog niet doet

- Vierdaagse-content, beeldbank en templates blijven in deze repository; een ander merk levert eigen bronnen en huisstijl.
- Geen automatische schema-migratie.
- Geen livegang of uitrol naar Kerklicht, Buitengast, Kerkje van Persingen of CruiseStarter.
- Website-attributie slaat `utm_content` nog niet overal op; de motor bewaart de getagde URL wel in de social publicatiehistorie.
- Contentgeneratie, logo-laden en batchrenders blijven voorlopig aan de Vierdaagse-huisstijl gekoppeld. Een adopter gebruikt eerst config, UTM, dashboardinstellingen, rechten, planner en publishers.

## Eerste beoogde adopter: CruiseStarter

Deze PR rolt niets uit naar CruiseStarter. Het plan staat in de pull request: eigen repo, eigen database, `SOCIAL_BRAND_ID=cruisestarter`, Studio standaard uit, CS_*-livepoorten blijven dicht tot aparte vrijgave.
