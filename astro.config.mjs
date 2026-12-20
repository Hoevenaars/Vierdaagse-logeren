// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { isIndexablePath } from './src/lib/seo-policy.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.vierdaagselogeren.nl',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: page => isIndexablePath(new URL(page).pathname) })],
  redirects: {
    '/camping': '/campings/',
    '/en/camping': '/en/campings/',
    '/de/camping': '/de/campings/',
    '/accommodatie-aanmelden': '/verblijf-aanbieden/',
    '/en/accommodatie-aanmelden': '/en/verblijf-aanbieden/',
    '/de/accommodatie-aanmelden': '/de/verblijf-aanbieden/',
  },
  i18n: {
    locales: ['nl', 'en', 'de'],
    defaultLocale: 'nl',
    routing: {
      prefixDefaultLocale: false, // NL blijft op /, EN/DE krijgen /en/ en /de/ prefix
    },
  },
});
