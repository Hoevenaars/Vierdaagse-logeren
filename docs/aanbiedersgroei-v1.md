# Aanbiedersgroei V1 — nulmeting, implementatie en oplevering

Datum nulmeting: 20 december 2026 (Europe/Amsterdam).
Branch: `cursor/aanbiedersgroei-v1-deec`.
Productie is niet gewijzigd. Er zijn geen acquisitiemails verzonden. De databasemigratie is niet toegepast.

## 1. Nulmeting en oorzaakanalyse

### Vraag van lopers
Bron: `public.vierdaagse_aanmeldingen` op het bestaande Fluweel-project. Alleen aggregaten, geen persoonsgegevens in dit rapport.

| Maat | Ruwe rijen | Na testdata- en duplicaatfilter |
| --- | ---: | ---: |
| Lopersaanmeldingen | 14 | 7 unieke niet-test zoekaanvragen |
| Gezochte slaapplaatsen | 28 | 14 |
| Aanbiedersaanmeldingen | 2 | 0 (beide gemarkeerd als testdata) |
| Status | alles `new` | — |

Unieke niet-test vraag per type: B&B 4 groepen / 6 bedden, particulier 2 / 3, hotel 1 / 5. Camping en groepsverblijf komen in de gefilterde set niet voor.

Lopers vulden geen plaats in. 8 van 14 ruwe lopersrijen vroegen optioneel partnercontact; dat is geen toestemming om gegevens te delen.

### Aanbodzijde
- Publieke seedlijst bevat campingreferenties, geen aangemelde en gepubliceerde aanbieders.
- Aanbiederspagina: `/verblijf-aanbieden/` (NL/EN/DE).
- Search Console, 20 sep–17 dec 2026: 20 klikken, 805 vertoningen, gemiddelde positie 33.
- `/verblijf-aanbieden/` heeft in die periode geen zoekvertoningen en is “gevonden, momenteel niet geïndexeerd”.
- Bijna geen zoekintentie rond aanbieden/verhuren; wel lopersintentie rond overnachten, camping en B&B.
- Homepage had geen hoofdnavigatie. De homepagefooter miste de aanbiederslink. Op andere pagina’s stond alleen een footerlink.
- Aanbiedersformulier werkte, inclusief opslag, honeypot, eigenaarsmelding en bevestigingsmail.
- Geen matching, geen acquisitiemodule, geen publieke vraagcijfers, geen rate limiting naast honeypot.
- Analytics: first-party `/api/track` logt alleen naar serverlogs; geen marketingcookies.

### Oorzaak
Het primaire probleem is **zichtbaarheid en propositie**, niet het ontbreken van een lopersformulier. Lopers melden zich aan. Aanbieders zien de route nauwelijks, de pagina is niet geïndexeerd, de boodschap was aanbodgericht (“ik bied een verblijf aan”) en er was geen commercieel bewijs van vraag. Formulierconversie is daardoor nog niet betrouwbaar te meten. Techniek is bruikbaar, met gaten in duplicaatdetectie, snelheidslimiet, matching en beheerinzicht.

### Commerciële afwijking
De opdracht gaat uit van gratis deelname zonder commissie of abonnement. Gastgezintekst zegt: geen commissie. De privacyverklaring en `llms.txt` zeggen dat het platform een introductievergoeding **kan** ontvangen. Dat is geen abonnement, maar wel een mogelijke vergoeding. V1-copy belooft daarom gratis aanmelden en geen abonnement, en claimt geen “nooit een vergoeding”.

## 2. Bestaand versus nieuw

| Onderdeel | Bestaand | V1 |
| --- | --- | --- |
| Lopersflow homepage | Behouden | Ongewijzigd formulier |
| Aanbieders-URL | `/verblijf-aanbieden` | Zelfde URL, nieuwe propositie |
| Homepage aanbieder | Compact formulier | Compact CTA-blok naar de aanbiederspagina |
| Navigatie | Alleen logo en taal | Subtiele headerlink + footerlink, ook op home |
| Vraagcijfers | Geen | Server-side aggregatie met privacy-drempel |
| Matching | Geen | Deterministische V1, alleen in beheer |
| Acquisitie | Geen | Prospectlijst + concepten, geen verzending |
| Database | Alleen aanmeldingentabel | Migratie voorbereid, niet toegepast |

Kopvast Scout Engine is een apart product met eigen database, website-scans en outreach. Die tabellen en mailstromen zijn niet gekoppeld. Alleen het patroon is hergebruikt: prospect, status, concept, suppressie, geen automatische verzending.

## 3. Implementatieplan

P0: audit, propositie, bestaande URL, CTA’s, kort formulier, conversie-events.
P1: vraagcijfers, matching V1, beheerdashboard, acquisitiebeheer, eerste prospectselectie.
P2: zie hieronder. Niets mergen of live zetten zonder akkoord.

## 4. P2 haalbaarheid
- Geautomatiseerde prospectdiscovery: haalbaar later, alleen met bronvoorwaarden, deduplicatie en menselijke review. Niet in V1.
- Uitgebreidere matching: beschikbaarheids- en nachtvelden eerst nodig.
- Segmentatie: pas zinvol bij meer aanbieders en regio’s.
- Extra SEO: eerst indexatie van `/verblijf-aanbieden/` afwachten. Geen dunne regiopagina’s.

## 5. Security en privacy
- Geen publieke leestoegang tot aanmeldingen.
- Vraagcijfers via server-side aggregatie, cache 5 minuten, drempel 5 groepen, type/regio pas vanaf 3.
- Testdata, dubbele e-mails en gesloten aanvragen vallen buiten actieve vraag.
- Matching deelt geen contactgegevens en verstuurt geen automatische matchmails.
- Acquisitie maakt alleen concepten. Een openbaar zakelijk adres is geen toestemming.
- Bestaande RLS blijft: insert met write-key, admin-select met admin-key.
- Nieuwe tabellen staan in de migratie met RLS en zonder anon-rechten. Niet toegepast.
- Rate limiting is per isolate, plus honeypot. Geen nieuwe betaalde dienst.
- Preview kan dezelfde productiedatabase en mailkeys gebruiken. Test daarom niet met echte inzendingen op preview.

## 6. SEO-regressie
- Bestaande URL behouden.
- `/accommodatie-aanmelden` redirect naar de bestaande pagina.
- Unieke title, description, canonical, hreflang en FAQ-structured data.
- Sitemap blijft via bestaande indexatieregels.
- Homepage blijft lopergericht.
- Geen doorway pages.

## 7. Kosten
Geen nieuwe betaalde software. Extra Vercel-functies en Supabase-reads blijven binnen de bestaande projecten. Mailvolume stijgt alleen bij echte nieuwe aanmeldingen.

## 8. Rollback
1. Branch niet mergen.
2. Als later wel gemerged: revert de merge-commit.
3. Migratie niet toepassen; als die later wel is toegepast: nieuwe tabellen ongebruikt laten of droppen na backup. Kolommen zijn nullable en backward-compatible.
4. Vercel production blijft op de huidige `main`-deployment tot expliciet akkoord.

## 9. KPI-herijking
De voorgestelde 25 aanmeldingen in 30 dagen is ambitieus bij 20 organische klikken in drie maanden. Eerst zichtbaarheid en propositie meten: `provider_page_view`, CTA-klikken en formulierstarts. Targets herijken na indexatie en eerste echte aanbieders.

## 10. Testprotocol
Zie `scripts/provider-growth.test.mjs`, bestaande form/admin/SEO-tests en de preview. Gebruik alleen fictieve gegevens. Geen mail naar bestaande lopers of aanbieders.
