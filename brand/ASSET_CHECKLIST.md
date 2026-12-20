# Brand V1 — Cursor acceptance checklist

1. Import the original approved reference PNG from the supplied Cursor ZIP into `/brand/master/logo-approved-reference.png` without modification.
2. Create a faithful vector `logo-master.svg`, without embedded raster content; visually compare to approved reference and request approval before replacing it as source of truth.
3. Export horizontal/stacked/light/dark variants, icon-only SVG, 16/32/48 favicon, 180 Apple Touch, 192/512 PWA icons, 512 Instagram avatar and Open Graph 1200x630.
4. Check legibility at 16/32/64 pixels; simplify only the icon-only variant with explicit approval.
5. Update site/email/social references through centralized asset paths; preserve SEO and functional behavior.
6. Add tests for asset references and prevent unauthorized master changes via CODEOWNERS/branch protection.
7. Deliver screenshots and tests; no production deployment before approval.
