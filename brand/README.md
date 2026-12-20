# Brand assets

| Path | Role |
| --- | --- |
| `master/logo-approved-reference.png` | Approved raster, imported unmodified |
| `master/logo-master.svg` | Traced vector candidate, pending owner approval |
| `master/logo-icon.svg` | Traced icon-only candidate |
| `master/logo-wordmark.svg` | Traced wordmark candidate |
| `exports/provisional/` | Preliminary crops from the ZIP |
| `exports/final/` | Review exports for web, mail, social and icons |

Regenerate candidate exports with:

```
python3 scripts/brand_export.py
```

The approved PNG hash is checked before any export. Production release still needs owner approval.

Runtime code loads logos through `src/lib/brand-assets.mjs`. Instagram uses `exports/final/instagram-512.png` and stays unpublished until a separate owner approval.
