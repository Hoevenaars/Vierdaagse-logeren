# Walker-first landing page

The production experience is one short form, directly visible on the homepage and informational accommodation landing pages in NL/EN/DE. No quiz, multi-step finder, modal, forced navigation, account, ranking, or live availability promises. Name, email, accommodation preference and explicit processing consent are collected. A genuine successful API response replaces the form with an inline confirmation.

The existing provider signup remains unchanged and accessible through the modest footer link. SEO articles remain below the primary form; ordinary informational links are retained. The API accepts missing party size for walkers and persists null, rather than inventing a value. Hosted Fluweel migration: `vierdaagse_walker_optional_party_size`; it changes only the walker requirement on public.vierdaagse_aanmeldingen, not provider validation, RLS or other Fluweel tables.

Separate informed consent is still required before sharing personal data with a specific provider, including a paid introduction. No automated marketing, matching, or sale is enabled.

Release: check the production build, page rendering in each language, valid/invalid submissions and confirmation. A successful build alone is not proof of actual DB storage. No new tables.
