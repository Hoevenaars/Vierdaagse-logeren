# Instagram @vierdaagselogeren

De website linkt in de footer naar [instagram.com/vierdaagselogeren](https://www.instagram.com/vierdaagselogeren/). De social studio gebruikt hetzelfde account.

## Wat al klaarstaat

- Publiek profiel: `@vierdaagselogeren`
- Studio toont de koppelstatus
- Publicatie gebruikt Instagram Login en `graph.instagram.com`
- Live posten blijft uit zolang `SOCIAL_LIVE_PUBLISH` niet `1` is

## Koppelen

1. Zet het Instagram-account om naar een professioneel account (Creator of Business).
2. Maak een Meta-app met Instagram Login.
3. Zet deze redirect-URI’s in de app:
   - `http://127.0.0.1:4177/api/social-instagram-callback`
   - `https://www.vierdaagselogeren.nl/api/social-instagram-callback`
4. Zet `INSTAGRAM_APP_ID` en `INSTAGRAM_APP_SECRET` lokaal of op Vercel.
5. Open de studio en kies **Koppel Instagram**. Log in als `@vierdaagselogeren`.
6. Lokaal bewaart de studio het token in `.data/instagram-connection.json`. Op Vercel horen `INSTAGRAM_ACCESS_TOKEN` en `INSTAGRAM_USER_ID` in de projectgeheimen, omdat schijfopslag daar niet blijft staan.

## Later automatisch posten

Goedkeuren blijft bij de eigenaar. Pas als het account gekoppeld is én `SOCIAL_LIVE_PUBLISH=1` staat, mag de studio een goedgekeurde Instagram-post live zetten. Facebook live publiceren is nog niet gekoppeld.

De Instagram-avatar `brand/exports/final/instagram-512.png` blijft unpublished tot aparte goedkeuring. Deze wijziging uploadt niets naar het Instagram-profiel.
