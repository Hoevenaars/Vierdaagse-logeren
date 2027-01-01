# Eigen social engine

Deze motor is bewust klein. VierdaagseLogeren.nl blijft de bron voor content, goedkeuring en Brand Identity V1.0. Er is geen extra VPS, geen Postiz en geen BrightBean.

Merkconfiguratie, UTM en adoptie door een andere site: zie `packages/social-engine/README.md`. Vierdaagse blijft de standaardconfiguratie; Studio-instellingen en noodstoppen blijven ongewijzigd.

## Kosten

- Software: €0, eigen code in deze repo.
- Hosting: dezelfde Vercel-site. Geen extra server.
- Opslag lokaal: `.data/social-studio.json`.
- Opslag op Vercel: `vierdaagse_social_studio` en `vierdaagse_social_media` op de bestaande Vierdaagse-database.
- Live Meta-publicatie: uit tot `SOCIAL_LIVE_PUBLISH=1`.
- Instagram-doelaccount: `@vierdaagselogeren`. Koppelen: zie `docs/instagram.md`.

Vercel Hobby-cron is te grof voor strakke posttijden. Daarom plant de studio zelf in, en publiceert een lokale of later goedgekeurde cron alleen gesimuleerd.

## Lokaal

```sh
npx tsx scripts/social-studio-local.mjs
```

Open `http://127.0.0.1:4177/studio/`.

## Regels

- Alleen paden uit `src/lib/brand-assets.mjs`.
- Instagram vereist een officieel beeld.
- Alleen de eigenaar keurt goed en plant in.
- Cursor/MCP mag concepten maken, niet goedkeuren of publiceren.
- `instagram-512.png` blijft unpublished.
- `SOCIAL_LIVE_PUBLISH` blijft uit tot aparte eigenaarsgoedkeuring.
- Instagram-publicatie gebruikt `@vierdaagselogeren` via Instagram Login.

## Batch Engine V1.2

De eigenaar maakt een batch, uploadt JPEG/PNG/WebP en importeert teksten via plakken, TXT, CSV of JSON. De geverifieerde beeldank gaat automatisch mee. Een aangeleverde foto met rechtenvinkje is bruikbaar. Originelen blijven ongewijzigd, niet in Git. Verwerking gebruikt een fallback zonder betaalde AI. Het officiële logo komt alleen uit de merkbibliotheek.

Standaardplanning: 5 berichten per week, 3 voor wandelaars en 2 voor aanbieders, tijdzone Europe/Amsterdam. Ontbreekt materiaal, dan komen er minder posts en een lijst met wat ontbreekt.

## Websitecontent V1.2.1

De batchmachine kan websitecontent uit de repository lezen, combineren met eigen foto’s en teksten, en bronwijzigingen herkennen. Zie `docs/social-batch-engine-v1.2.1.md`.

## Correctieronde V1.2.2

Goedkeuring, fotorechten, bronvernieuwing en de renderpipeline zijn aangescherpt. Zie `docs/social-batch-engine-v1.2.2.md`.

## Visual Engine V2

De batchrenders gebruiken Sharp met officiële fonts, het officiële logo en drie templates. Zie `docs/social-visual-engine-v2.md`.

## Productie

Deze code wijzigt de live site niet vanzelf. De studio-API blijft dicht zonder lokale vlag of bestaande owner-sessie. Geen cron in `vercel.json`.
