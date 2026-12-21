// One policy shared by static metadata and the sitemap.
export const CAMPING_CITY_SLUGS = [
  'beek-ubbergen',
  'berg-en-dal',
  'beuningen',
  'cuijk',
  'elst',
  'groesbeek',
  'heumen',
  'lent',
  'malden',
  'millingen-aan-de-rijn',
  'molenhoek',
  'mook',
  'nijmegen',
  'persingen',
  'wijchen',
];

export function canonicalPagePath(pathname) {
  return pathname.replace(/\/+$/, '') + '/';
}

export function isCampingCityPath(pathname) {
  const page = stripLocale(pathname);
  const match = page.match(/^\/campings\/([^/]+)$/);
  return Boolean(match && CAMPING_CITY_SLUGS.includes(match[1]));
}

export function isIndexablePath(pathname) {
  const page = stripLocale(pathname);
  if (/^\/(?:admin|api|studio)(?:\/|$)/.test(page)) return false;
  if (/^\/(?:404(?:\.html)?|camping|vergelijk|verblijf-zoeken)$/.test(page)) return false;
  if (/^\/campings\/.+/.test(page)) return isCampingCityPath(pathname);
  return true;
}

function stripLocale(pathname) {
  return pathname.replace(/^\/(?:en|de)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
}
