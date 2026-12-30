# SEO/GEO: Vierdaagse Logeren 2027

Competitive review, 2026-12-03:
- Vierdaagsebed: established host-family specialist, official 4Daagse reference and Visit Nijmegen publicity, transition of ownership in 2026. Registration currently closed until January 2027. Public FAQ, host and walker routes, real experience stories, terms and transport guidance. 2026 rates are historical, not 2027 prices.
- Sources: https://www.vierdaagsebed.nl/ ; /wandelaar/ ; /gastgezin/ ; /veelgestelde-vragen/ ; /faq/ ; /verhalen/ ; /algemene-voorwaarden/ ; https://www.4daagse.nl/meedoen/de-4daagseweek/regel-tijdig-een-plek-om-te-overnachten ; https://www.visitnijmegen.com/ontdek/nijmeegse-vierdaagse/vierdaagsebed
- Differentiation: free, non-binding lead capture for all accommodation types, no platform commission, no payment or reservation on site, direct agreement after separate consent. No copying competitor text, images or testimonials.
- Source-backed 2027 event facts and provider references. References are not registrations or proof of vacancies. Refresh periodically. Buitengast affiliation explicitly disclosed; alphabetical listing.
- NL/EN/DE content, canonical/hreflang, crawlable links, sitemap excludes unverified legacy listings and obsolete comparison. Area pages retained. No paid-placement or fabricated claims.
- Primary intents: accommodation 2027, camping, hotel/B&B, private stays, group stays, become a host family, booking timing and region.
- Before launch: build, verify all localized pages and hreflang, submit sitemap in Search Console, verify rate limits and actual signup persistence; review local information estimates. Obtain authentic testimonials only with consent; pursue legitimate editorial references from relevant regional organizations and providers.
- No ranking guarantee; no measured competitor backlink, keyword or Lighthouse baseline yet. Track organic impressions, clicks, qualified submissions and conversions. Google guidance: https://developers.google.com/search/docs/appearance/ai-features . llms.txt is supplemental, not a Google ranking requirement.

## Technical SEO maintenance
- Robots.txt permits crawling of public pages and resources, while excluding administrative and API paths. It is not an access-control mechanism; obsolete public URLs remain crawlable so noindex can be read.
- Canonical URLs, language alternates, sitemap entries and internal links all use a trailing slash. Vercel `trailingSlash: true` sends a permanent redirect from the slashless variant to that canonical URL. Dedicated noindex signup routes remain usable, but are omitted from the sitemap, with the homepage targeting the broad accommodation query. Legacy aliases, search/filter paths, unverified provider listings and the 404 page are excluded.
- City camping pages such as `/campings/nijmegen/` are indexable landing pages with unique copy. They do not invent listings or availability. Unverified provider detail pages stay `noindex`.
- `hreflang` includes self-referencing `nl`/`en`/`de` tags plus `x-default` pointing at the Dutch URL. Language versions keep the shared Dutch path segments; the language tags, not translated slugs, tell Google which version to serve.
- Build-time audit validates every sitemap entry, metadata, hreflang reciprocity, trailing-slash consistency, real static targets, and robots rules. No keyword-stuffed pages, invented lastmod, fake reviews or ranking guarantees.
- Search Console submission, indexing requests and real search performance require an authorised Search Console account. Do not send indexing API requests for ordinary web pages. External references require editorial relevance and independent approval.
