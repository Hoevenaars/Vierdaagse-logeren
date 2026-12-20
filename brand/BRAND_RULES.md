# VierdaagseLogeren.nl — Brand Identity V1.0

The approved raster reference is `brand/master/logo-approved-reference.png`, imported unmodified from `VierdaagseLogeren_Brand_V1_Cursor.zip`.

The original ChatGPT filename was `logo_on_white_background_a_bold_modern_wordmark.png`.

## Non-negotiable rules
- Never generate, redraw, improvise or modify the logo with AI.
- Only use the approved image until the exact vector master has been visually verified and explicitly approved.
- After approval, `/brand/master/logo-master.svg` is the canonical source. All exports derive from it.
- Do not use provisional icon crops as final production assets without visual review.
- Apply fixed official assets to web, favicon, social, emails, Open Graph and marketing templates.
- Changes to master require explicit owner approval and visual regression review.
- No production changes in this branch.

## Approved reference
`master/logo-approved-reference.png` is the approved source image. Do not redraw, regenerate or reinterpret it with AI.

## Provisional exports
The raster icon sizes and favicon in `exports/provisional/` are preliminary crops from the approved image, not a validated vector master. They stay in the repository for comparison. Verified exports live in `exports/final/` and are derived from the traced vector candidate.

## Source of truth
Until the owner approves vector fidelity, the approved PNG remains the visual source of truth. `master/logo-master.svg` is a traced candidate, not yet the canonical master. After approval, all variants derive from that SVG. Do not silently substitute logos in marketing, email, web, social posts, or AI generation. Use the fixed files under `/public/brand/` and the matching favicon, PWA and Open Graph files.

## Official public paths
- Horizontal logo: `/brand/logo-horizontal.svg` and `/brand/logo-horizontal.png`
- Icon: `/brand/logo-icon.svg`
- Favicon: `/favicon.svg` and `/favicon.ico`
- Apple Touch Icon: `/apple-touch-icon.png`
- PWA: `/icon-192.png`, `/icon-512.png`
- Open Graph: `/og-image.png`

Load these paths only through `src/lib/brand-assets.mjs`. That module is the central brand library and allowlist for the website, 404 page, admin, email, Open Graph and the future content machine.

## Favicon
Keep the current official 16 px pin from `brand/exports/final/favicon-16.png` and the matching `/favicon.ico` frame. Larger sizes use the existing official exports. Do not invent a new favicon variant.

## Instagram
The official avatar is `brand/exports/final/instagram-512.png`. It stays unpublished until the owner separately approves an Instagram upload. Do not change an external profile from this repository.

## AI content
Any future AI-generated page, email, social image, advertisement or illustration that shows the brand must place one of the official files above. AI tools must not invent a new mark, wordmark, pin, bridge or colourway. AI must never generate, redraw, replace or upload a logo. The content machine loads the logo only through `loadContentMachineLogo()` and the allowlist in `src/lib/brand-assets.mjs`.

## Release policy
Do not publish to production until the owner approves vector fidelity and visual regressions, SEO assets, responsive headers and all icon sizes have been verified.
