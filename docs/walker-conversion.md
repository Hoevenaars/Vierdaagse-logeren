# Walker-first landing page

## Scope
- Homepage presents a free interactive stay finder above informational sections; provider registration remains a dedicated page accessible through a modest footer link or direct outreach; no promotional provider CTA on the homepage or walker search form. Each of seven accommodation choices reveals useful, localized guidance and relevant guide links immediately, without registration. An optional request form is preselected only after the visitor actively requests assistance. No search choices or contact fields are sent until the visitor explicitly submits the request. No promises of live inventory or guaranteed accommodation.
- Same endpoint and existing minimum Fluweel table; no new fields required, no tracking, no third-party exports. Optional town, desired nights and budget only to assist the actual accommodation request. No collection of additional identifiers or sensitive data.
- Full NL/EN/DE content, existing URLs, sources and SEO copy preserved.
- Privacy disclosure explains that an ordinary request does not authorise selling personal data or sharing it commercially. Any proposed paid introduction must use a later separate, informed opt-in for a concrete recipient and purpose, disclose the fee and data, allow refusal/withdrawal, and preserve evidence. Existing requests are not eligible for paid sharing without that consent. No automated marketing or sale enabled by this PR.

## Release checks
- Review mobile (320/375/430px), desktop (1024/1440px), focus order, language links, native form validation, optional preferences, error and success states.
- Verify request is actually stored before success; test preview with synthetic data and remove test record. Verify no real visitor data is sent to any provider.
- Before any paid introduction: confirm controller identity, legal basis, recipients, retention, withdrawal process, consent version and evidence, terms with recipients and marketing rules. Do not treat this UI as legal clearance.
