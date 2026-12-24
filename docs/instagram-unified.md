# Meta Unified Login: koppeling en publicatieketen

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
   abusievelijk ingestelde live-publicatievlag in Preview.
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
- De read-only accountcontrole wijzigt geen content, fotorechten, planning, database of approvals.
- Geen publicatierechten bewezen door de leescontrole. De API kan het token
  intrekken ondanks een configuratie zonder vaste vervaldatum.
- De publicatieketen hieronder voegt deze onderdelen toe; live testen volgt pas na expliciete toestemming.
- Business Login OAuth-code-exchange en multibrand credentialopslag zijn
  vervolgstappen; deze fase gebruikt het handmatig geautoriseerde Preview-token.

Referentie: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started

## Publicatieketen (concept-PR; geen live activering)

- Alleen specifiek voor Vierdaagse Logeren bedoelde Instagram-batchposts kunnen
  live worden verwerkt, met individuele of batchgoedkeuring door de eigenaar.
  Ook alle carrouselslides (2–5) worden meegenomen. De huidige batchgenerator
  blijft de planning en de renders verzorgen.
- Een SHA-256 snapshot koppelt de caption, bronversies, fotorechten, contentversie
  en elke gerenderde slide aan de goedkeuring. Ontbrekende snapshots (ook oudere
  goedkeuringen) en gewijzigde rechten/beelden blokkeren publicatie.
- De database houdt één job per post bij onder `instagram-job:<id>`, plus een
  exclusieve Studio-lock `instagram:studio-lock:v1`. De bestaande tabellen en
  RLS blijven intact. Er is geen migratie nodig. Een tijdelijke, ondertekende
  JPEG-URL is alleen toegankelijk tijdens verwerking van de betreffende job.
- De worker maakt Meta-containers aan, controleert gereedheid en quotum, schrijft
  eerst duurzaam `publishing`, en verstuurt daarna precies één media_publish-call.
  Bij een onzekere uitkomst: `requires_reconciliation`; nooit automatisch opnieuw
  publiceren. Ook `failed_pre_publish` vereist een beheercontrole. Verwijder
  nooit publicatiejobs om een onzekere uitkomst te omzeilen. Na een crash kan
  een lock handmatig vrijgegeven worden, uitsluitend nadat vaststaat dat geen
  worker meer actief is. Een bekende succesvolle externe ID wordt hersteld naar
  de Studio zonder tweede Meta-call.
- Vercel cron: dagelijks 09:00 UTC, maximaal één nieuwe publicatiepoging per
  tick (10:00 wintertijd / 11:00 zomertijd; geen exacte minuutgarantie).
  Alleen verstreken geplande tijdstippen komen in aanmerking. Studio heeft
  daarnaast een handmatige aanroep; bij uitgeschakelde live vlaggen blijft de
  bestaande simulatie beschikbaar.
- De Preview kan uitsluitend de accountkoppeling verifiëren. Unit-tests gebruiken
  een fake DB en Meta; de Vercel-regressiebouw draait ook de echte JPEG-conversie.

### Activering na aparte goedkeuring

1. Controleer de Preview-build, regressietests en account-ID via de read-only
   accountcontrole. Controleer ook schrijf-/publicatierechten in Meta.
2. Na expliciet akkoord op release: merge en stel alleen in Production de
   server-side secrets `META_UNIFIED_ACCESS_TOKEN`, `CRON_SECRET` (minimaal 24
   tekens), `SOCIAL_PUBLISH_MEDIA_KEY` (minimaal 32 willekeurige tekens) en
   `SOCIAL_UNIFIED_ACCOUNT_ID` in. Houd de twee live-vlaggen uit en pauze aan.
3. Pas na afzonderlijke toestemming: stel `SOCIAL_PUBLICATION_NOT_BEFORE` in op
   de gewenste ISO-timestamp, zet `SOCIAL_PUBLISH_PAUSED=0`,
   `SOCIAL_UNIFIED_LIVE=1`, `SOCIAL_LIVE_PUBLISH=1` en redeploy. Keur een nieuwe
   post goed en plan deze in na de ingestelde timestamp. Doe eerst één expliciet
   geautoriseerde testpublicatie; controleer externe media-ID en de rechten.
4. Noodstop: zet `SOCIAL_PUBLISH_PAUSED=1` en redeploy. Een reeds verzonden
   media_publish-call kan niet worden teruggedraaid. Geen bestaande content of
   publicatielog verwijderen.

### Extra release-preflight

De Preview-build voert ook een uitsluitend lezende GET op
`/<Instagram-account-ID>/content_publishing_limit` uit (Graph v27.0).
De test logt alleen de geverifieerde professionele account-ID, een vaste status
en het quotum. Een leeg, uitgeput of geweigerd quotum blokkeert de Preview-build.
Dit bevestigt geen succesvolle media_publish-call; daarvoor is afzonderlijk
akkoord op één concrete testpost nodig. Geen container wordt aangemaakt.
