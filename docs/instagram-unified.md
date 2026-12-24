# Meta Unified Login: eerste koppeling

De bestaande Instagram Login-adapter blijft beschikbaar voor oudere configuraties.
Unified Login gebruikt een Business Integration System User Access Token (SUAT)
en graph.facebook.com/v27.0; de tokens zijn niet uitwisselbaar.

## Preview

1. Meta app 4524542237760608, configuratie 1733715848199311.
2. Selecteer bedrijfsmiddelen van Vierdaagselogeren, Instagram @vierdaagselogeren.
   Laat advertentieaccounts ongeselecteerd wanneer advertentiebeheer niet nodig is.
3. Bewaar het gegenereerde token in Vercel als Secret (META_UNIFIED_ACCESS_TOKEN).
   Beperk tot de vertrouwde Preview-branch. Deel het nooit in GitHub of chat.
4. Houd SOCIAL_LIVE_PUBLISH uit; de Unified-adapter blokkeert ook een
   abusievelijk ingestelde live-publicatievlag.
5. Bij een Preview-build met het token wordt uitsluitend een read-only
   accountcontrole uitgevoerd na de bestaande regressietests. Een succesvolle
   controle logt alleen de geverifieerde gebruikersnaam. Zonder token wordt de
   controle overgeslagen. Productiebuilds voeren deze controle niet uit.
6. In de beveiligde Studio rapporteert de status het resultaat van de controle.
   De bestaande owner-authenticatie en canonical-host beperking zijn ongewijzigd;
   de Preview-buildlog is daarom het eerste verificatiepunt.
7. Een lokale expliciete check is mogelijk met npm run check:instagram-unified,
   mits het token veilig in de procesomgeving beschikbaar is.

## Wat deze stap wel / niet doet

- GET /me?fields=client_business_id en GET /me/assigned_instagram_accounts.
- Strikte accountselectie op @vierdaagselogeren; geen fallback op persoonlijk
  of ander zakelijk account. Geen automatische live-publicatie.
- Geen wijzigingen in content, fotorechten, planning, database of approvals.
- Geen publicatierechten bewezen door de leescontrole. De API kan het token
  intrekken ondanks een configuratie zonder vaste vervaldatum.
- De volgende release moet durable mediaopslag, JPEG-output, carrouselcontainers,
  transactionele idempotente jobs en de finale approval/rights gate opleveren.
  Pas daarna een expliciet goedgekeurde testpublicatie.
- Business Login OAuth-code-exchange en multibrand credentialopslag zijn
  vervolgstappen; deze fase gebruikt het handmatig geautoriseerde Preview-token.

Referentie: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started
