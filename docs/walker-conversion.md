# Walker-first landing page

The production experience is one short form, directly visible on the homepage and informational accommodation landing pages in NL/EN/DE. No quiz, multi-step finder, modal, forced navigation, account, ranking, or live availability promises. Name, email, accommodation preference, required group size and explicit processing consent are collected. A genuine successful API response replaces the form with an inline confirmation.

The homepage has only the walker form and a secondary compact provider contact form. The provider form collects name or business name, email, town and optional phone. The existing dedicated provider page remains accessible. SEO articles remain on separate indexed pages; the homepage article is also published as a separate guide. The API accepts missing party size for walkers and persists null, rather than inventing a value. Hosted Fluweel migration: `vierdaagse_walker_optional_party_size`; it changes only the walker requirement on public.vierdaagse_aanmeldingen, not provider validation, RLS or other Fluweel tables.

Separate informed consent is still required before sharing personal data with a specific provider, including a paid introduction. No automated marketing, matching, or sale is enabled.

Release: check the production build, page rendering in each language, valid/invalid submissions and confirmation. A successful build alone is not proof of actual DB storage. No new tables. The migration vierdaagse_provider_contact_phone adds a nullable provider-only phone column with restricted insert privileges.

## Consent v2 (3 December 2026)
Scarcity is explained as limited accommodation supply, not fabricated inventory or countdowns. The walker form records a required enquiry/email opt-in and separate optional partner-contact preference. `partner_contact_requested` is NOT authority to transfer data. `consent_version` is server-validated; timestamp and locale already exist. Existing rows remain false/null. Before any disclosure, name the specific provider, disclose data, purpose and fee, obtain and retain specific approval, and check withdrawal. No transfer or email marketing automation activated. Verify controller legal identity, provider agreements, service-provider international transfer safeguards, retention and withdrawal operation before commercial introductions. Each applicable outreach email must have a simple opt-out. Migration `vierdaagse_partner_contact_preference` adds two columns in the existing Fluweel table; no new tables.

## Editorial pages
All non-home public pages use a restrained reading layout: readable measure, forest-green headings, understated links, accessible spacing, and no large acquisition form above article content. A single quiet, directly usable walker form follows relevant articles, with preference preselected on category pages; privacy, contact, about, sources and host-only pages do not receive walker forms. Homepage markup and hero styles remain unchanged. SEO text, URLs, canonical/hreflang and consent controls remain intact. No database or API changes.

## Photo hero
The approved photo-led desktop design is implemented with a full-width responsive hero, readable green overlay, live enquiry card, and subdued benefits/provider form below. The supplied local assets are optional at build time. Do not publish the logo until the organiser's permission has been confirmed. No affiliation claim is made. The footer has a short independent-service label instead of the former two-sentence disclaimer. Existing privacy controls and submission API are unchanged.

## Consent copy v3
Shortened the form in all three languages, removed the redundant uppercase tag, and placed the privacy notice link beside the concise partner disclosure. No broader consent: partner-contact preference remains optional, no data is shared without specific approval, and declining does not prevent assistance. The prior v2 wording remains in Git history. New registrations record `walker-2026-12-03-v3`; the API and existing database constraint accept v2 and v3 for compatibility. No historical records are rewritten.
