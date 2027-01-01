# Tracking, attributie en conversie

Cookieloze first-party meting voor vierdaagselogeren.nl. Geen nieuwe betaalde dienst. Productie wijzigt pas na vrijgave en migratie.

## Wat er nu gebeurt
- `/api/track` bewaarde events alleen in serverlogs. Deze wijziging slaat ze op in `vierdaagse_track_events`.
- Aanmeldingen krijgen first touch, last non-direct en `attribution_capture` (`recorded`, `unavailable`, `rejected`).
- Funnel: landing → formulier gestart → formulier verzonden → aanmelding compleet.
- Conversieratio = aanmeldingen / landingen. Landingen zijn geen exacte unieke personen.

## Privacy
Geen cookies, geen browseropslag, geen bezoekers-ID. First/last touch reizen mee via interne queryparameters. fbclid/gclid worden alleen als aanwezigheid bewaard.

## Migratie
Bestand: `supabase/migrations/20270101040000_vierdaagse_tracking_attribution.sql`.
Niet op productie zetten zonder akkoord. Tot die tijd blijven aanmeldingen werken; events worden dan niet bewaard.

## Env vars
Geen nieuwe variabelen. Nodig blijven `VIERDAAGSE_DB_URL`, `VIERDAAGSE_DB_PUBLISHABLE_KEY`, `VIERDAAGSE_DB_WRITE_KEY` en `VIERDAAGSE_ADMIN_DB_KEY`.
