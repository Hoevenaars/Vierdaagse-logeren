# Brand V1 test report

Date: 20 December 2026, 17:57 Europe/Amsterdam.

This branch is a review candidate. Nothing was published to production.

## Import

- Approved reference imported unmodified to `brand/master/logo-approved-reference.png`.
- SHA-256: `186cb8b016c148a09862966856d419cdebac3cabfb0b524a39192fd18a4dd772`
- Size: 2172×724 RGB PNG from `VierdaagseLogeren_Brand_V1_Cursor.zip`.
- Provisional exports imported unmodified to `brand/exports/provisional/`:
  - `favicon.ico`, `icon-16.png`, `icon-32.png`, `icon-48.png`, `icon-64.png`, `icon-180.png`, `icon-192.png`, `icon-512.png`

## Vector candidate

- `brand/master/logo-master.svg` was traced from the approved PNG with potrace.
- The SVG contains paths only. There is no embedded raster.
- Brand colours in the trace: `#01321E` and `#F97502`.
- Comparison against the cropped approved lockup:
  - mean absolute channel difference: 2.73
  - pixels differing by more than 18: 5.26%
  - pixels differing by more than 48: 0.97%
- The remaining differences sit on antialiased edges. Letterforms, pin, bridge and orange accent match the approved image.
- Status: **candidate, pending owner approval**. The approved PNG remains the visual source of truth until that approval.

## Exports checked

| Asset | Size | Result |
| --- | --- | --- |
| Horizontal / light SVG + PNG | 1786×575 | Pass |
| Dark horizontal and stacked variants | vector | Pass, green ink becomes white, orange stays |
| Stacked lockup | composed from traced icon + wordmark | Pass |
| Icon-only SVG | traced crop | Pass |
| Favicon 16 | 16×16 | Readable as a pin silhouette; bridge bars collapse |
| Favicon 32 | 32×32 | Pin, bridge and orange accent visible |
| Favicon 48 / 64 | 48 and 64 | Pass |
| Apple Touch Icon | 180×180 | Pass |
| PWA icons | 192 and 512 | Pass |
| Instagram avatar | 512×512 | Pass |
| Open Graph | 1200×630 | Pass, full lockup on white |

The icon-only mark was **not** simplified. At 16 px the bridge details are weak. Any simplified favicon needs explicit owner approval.

Provisional ZIP crops were reviewed and kept for comparison. Final review exports were regenerated from the vector candidate.

## Site, mail, SEO

- Header, 404, admin and schema/logo references now use the official files.
- Central paths live in `src/lib/brand-assets.mjs`.
- Confirmation mail uses `/brand/logo-horizontal.png`.
- Favicon, Apple Touch, manifest icons and `/og-image.png` were replaced.
- SEO audit passed: 126 canonical URLs, reciprocal hreflang, existing titles and descriptions unchanged.
- `npm run build` and the existing postbuild tests passed, including the new `test:brand` checks.

## Visual regression

Local `astro dev` at `http://localhost:4321`:

- Desktop 1280×800: homepage, campings, contact, EN, DE, 404 and admin header show the new lockup. Header stays one row.
- Mobile 390 / 360 / 320: first pass clipped the DE language link. Header now wraps below 720 px. Recheck: `scrollWidth` equals `innerWidth` on `/`, `/en/`, `/de/`, `/campings/` and `/contact/`.
- Email preview: logo loads at 220 px width.
- Old house logo no longer appears in built HTML.

## Release

- No production deploy.
- No merge.
- Owner approval is still required for vector fidelity, 16 px favicon treatment, and any production release.
- `.github/CODEOWNERS` requests review for brand masters. GitHub branch protection still has to be enabled by the owner.

## Finalization review, 20 December 2026

- `logo-master.svg` was compared again with `logo-approved-reference.png`. Composition, wordmark, pin, bridge, colours `#01321E` / `#F97502` and lockup proportions match. Mean channel difference remains 2.73.
- Technical conclusion: the vector is ready for definitive owner approval.
- `vector_status` stays `candidate_pending_owner_approval` until that explicit approval.
- The current official 16 px pin is retained. No new logo variants were drawn.
- Runtime logos load through `src/lib/brand-assets.mjs`. Instagram export `instagram-512.png` is present and unpublished.
