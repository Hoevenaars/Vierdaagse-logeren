## Brand and logo

The official logo is the approved reference `brand/master/logo-approved-reference.png`. Never generate, redraw, improvise, replace or modify the logo with AI. Load every logo only through `src/lib/brand-assets.mjs` (`BRAND_ASSETS`, `officialBrandAsset`, `loadContentMachineLogo`). Future AI content, pages, emails, social images and ads must use only those official files. Do not invent a new mark, wordmark, pin, bridge or colourway. `brand/master/logo-master.svg` stays a candidate until the owner approves vector fidelity. No production logo change without that approval.

The future content machine must not write logo files. It may only place an allowlisted path from the central brand library.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
