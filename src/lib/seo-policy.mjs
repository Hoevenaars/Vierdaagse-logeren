// One policy shared by static metadata and the sitemap.
export function canonicalPagePath(pathname) {
  return pathname.replace(/\/+$/, '') + '/';
}
export function isIndexablePath(pathname) {
  const page = pathname.replace(/^\/(?:en|de)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  return !/^\/(?:admin|api|studio)(?:\/|$)/.test(page)
    && !/^\/(?:404(?:\.html)?|camping|vergelijk|verblijf-zoeken)$/.test(page)
    && !/^\/campings\/.+/.test(page);
}
