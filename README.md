# Vierdaagse Logeren

Astro (NL/EN/DE): gratis verblijfsgidsen, verblijfsfinder en aanmeldformulieren. Geen live voorraad, boekingen of prijsvergelijking. Aanmeldingen gaan naar de afgeschermde bestaande tabel; geen commerciële doorgifte zonder afzonderlijke toestemming.

## Lokaal

```sh
npm ci
npm run dev
npm test
npm run test:content
npm run build
```

Publieke accommodatieverwijzingen staan in `src/data/verified-stay-sources.json`: primaire bron, raadpleegdatum, status en expliciet onbekende beschikbaarheid. Geen seed-aanbod in productie. De 22 lokale gidsen staan in `src/data/area-guides.json`; `src/data/authority.json` bevat de verdiepende gidsen. Oude demo- en vergelijkroutes zijn verwijderd of verwijzen naar de actuele gids. Alleen het contactformulier en het aanmeldformulier zijn actief.

Zie `docs/reliability-review.md` en `docs/lead-platform-mvp.md`. De oude SQL-migratie is niet het Fluweel-schema; pas deze niet toe op de gedeelde database.
