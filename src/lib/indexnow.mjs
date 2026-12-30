// IndexNow key and canonical host. The key is public by design: search engines
// fetch https://www.vierdaagselogeren.nl/<key>.txt to verify ownership.
export const INDEXNOW_KEY = 'e276a376abbe01423a81beafd27304e0';
export const INDEXNOW_HOST = 'www.vierdaagselogeren.nl';
export const INDEXNOW_ORIGIN = 'https://www.vierdaagselogeren.nl';
export const INDEXNOW_KEY_LOCATION = INDEXNOW_ORIGIN + '/' + INDEXNOW_KEY + '.txt';
export const INDEXNOW_SITEMAP_INDEX = INDEXNOW_ORIGIN + '/sitemap-index.xml';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
export const INDEXNOW_KEY_FILE = INDEXNOW_KEY + '.txt';

export function isProductionIndexNowDeploy(environment, state) {
  return state === 'success' && environment === 'Production';
}

export function isCanonicalIndexNowUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && url.hostname === INDEXNOW_HOST
      && url.hash === ''
      && url.username === ''
      && url.password === '';
  } catch {
    return false;
  }
}

export function extractLocs(xml) {
  return [...String(xml).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(match => match[1].trim());
}

export function canonicalSitemapUrls(locs) {
  const unique = [];
  const seen = new Set();
  for (const loc of locs) {
    if (!isCanonicalIndexNowUrl(loc) || seen.has(loc)) continue;
    seen.add(loc);
    unique.push(loc);
  }
  return unique;
}

export function diffIndexNowUrls(currentHashes, previousHashes) {
  const previous = previousHashes && typeof previousHashes === 'object' ? previousHashes : null;
  if (!previous) return Object.keys(currentHashes).sort();
  const changed = [];
  for (const [url, hash] of Object.entries(currentHashes)) {
    if (previous[url] !== hash) changed.push(url);
  }
  for (const url of Object.keys(previous)) {
    if (!(url in currentHashes) && isCanonicalIndexNowUrl(url)) changed.push(url);
  }
  return [...new Set(changed)].sort();
}

export function indexNowPayload(urlList) {
  return {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: INDEXNOW_KEY_LOCATION,
    urlList,
  };
}
