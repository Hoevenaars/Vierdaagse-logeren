// Honest last-updated dates from git history of the published copy.
// Do not stamp "today" or copy a source-consult date onto pages whose text changed later.
import { CAMPING_CITY_SLUGS } from './seo-policy.mjs';

const SOURCE_REVIEW = '2026-12-03';

const MONTHS = {
  nl: ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};

/** @typedef {'nl'|'en'|'de'} Locale */

export function localeFromPath(pathname) {
  if (pathname === '/en' || pathname.startsWith('/en/')) return 'en';
  if (pathname === '/de' || pathname.startsWith('/de/')) return 'de';
  return 'nl';
}

export function pagePath(pathname) {
  return pathname.replace(/^\/(?:en|de)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
}

/**
 * Last date the visible page content was written or checked in git.
 * Returns null when the page is not a dated information page.
 * @param {string} pathname
 * @returns {string|null}
 */
export function contentUpdatedOn(pathname) {
  const locale = localeFromPath(pathname);
  const page = pagePath(pathname);

  if (page === '/contact' || page === '/over-ons' || page === '/privacy') return null;

  if (page === '/') return '2026-12-20';
  if (page === '/faq') return locale === 'nl' ? '2026-12-24' : SOURCE_REVIEW;
  if (page === '/gebied' || page.startsWith('/gebied/')) return SOURCE_REVIEW;
  if (page === '/gids/overnachten') return locale === 'nl' ? '2026-12-24' : SOURCE_REVIEW;
  if (page === '/gids/kosten' || page === '/gids/bereikbaarheid' || page === '/gids/last-minute' || page === '/gids/bronnen') {
    return SOURCE_REVIEW;
  }
  if (page === '/gids/wanneer-boeken') return SOURCE_REVIEW;
  if (page === '/gids/internationale-lopers') return '2026-08-16';
  if (page === '/campings' || page === '/campings/nijmegen') return '2026-12-24';
  if (page.startsWith('/campings/')) {
    const slug = page.slice('/campings/'.length);
    return CAMPING_CITY_SLUGS.includes(slug) ? '2026-12-20' : null;
  }
  if (page === '/hotels-bb' || page === '/particuliere-verhuur') return locale === 'nl' ? '2026-12-24' : SOURCE_REVIEW;
  if (page === '/gastgezin' || page === '/groepsverblijf' || page === '/blarenzorg') return SOURCE_REVIEW;
  if (page === '/verblijf-aanbieden') return '2026-12-20';
  return null;
}

export function formatLongDate(iso, locale) {
  const [year, month, day] = iso.split('-').map(Number);
  const monthName = MONTHS[locale][month - 1];
  if (locale === 'de') return `${day}. ${monthName} ${year}`;
  return `${day} ${monthName} ${year}`;
}

export function updatedLabel(iso, locale) {
  const date = formatLongDate(iso, locale);
  if (locale === 'en') return `Last updated on ${date}`;
  if (locale === 'de') return `Zuletzt aktualisiert am ${date}`;
  return `Laatst bijgewerkt op ${date}`;
}

export function stayJumpLabel(locale) {
  if (locale === 'en') return 'Ask us to find a stay';
  if (locale === 'de') return 'Schlafplatz suchen lassen';
  return 'Slaapplek laten zoeken';
}
