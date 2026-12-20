/** Official Vierdaagse Logeren brand asset paths.
 *  Use these fixed files only. Do not generate, redraw or substitute the logo.
 *  AI and the future content machine must load logos only through this module.
 */

export const BRAND_SITE = 'https://www.vierdaagselogeren.nl';

export const BRAND_ASSETS = Object.freeze({
  horizontalSvg: '/brand/logo-horizontal.svg',
  horizontalPng: '/brand/logo-horizontal.png',
  horizontalDarkSvg: '/brand/logo-horizontal-dark.svg',
  stackedSvg: '/brand/logo-stacked.svg',
  iconSvg: '/brand/logo-icon.svg',
  faviconSvg: '/favicon.svg',
  faviconIco: '/favicon.ico',
  appleTouchIcon: '/apple-touch-icon.png',
  icon192: '/icon-192.png',
  icon512: '/icon-512.png',
  ogImage: '/og-image.png',
});

/** Byte-identical official copies kept for old public URLs. Do not use in new UI. */
export const BRAND_ALIAS_ASSETS = Object.freeze({
  horizontalSvg: '/logos/logo-horizontaal.svg',
  horizontalPng: '/logos/logo-horizontaal.png',
  iconSvg: '/logos/logo-icon-effen.svg',
  iconPng: '/logos/logo-icon-effen.png',
});

/** Unpublished social export. Do not copy to /public or upload without owner approval. */
export const BRAND_SOCIAL = Object.freeze({
  instagramAvatarExport: 'brand/exports/final/instagram-512.png',
  instagramAvatarSize: 512,
  instagramAvatarPublicPath: null,
});

export const BRAND_OG = Object.freeze({
  width: 1200,
  height: 630,
  alt: 'Vierdaagse Logeren',
});

export const BRAND_LOGO_ALT = 'Vierdaagse Logeren';

export const BRAND_ALLOWLIST = Object.freeze([
  ...Object.values(BRAND_ASSETS),
  ...Object.values(BRAND_ALIAS_ASSETS),
]);

const ALLOWLIST = new Set(BRAND_ALLOWLIST);

export function isOfficialBrandAsset(path) {
  return typeof path === 'string' && ALLOWLIST.has(path);
}

export function officialBrandAssetPath(path) {
  if (!isOfficialBrandAsset(path)) {
    throw new Error(`Unofficial brand asset: ${path}`);
  }
  return path;
}

export function officialBrandAsset(key) {
  const path = BRAND_ASSETS[key];
  if (!path) {
    throw new Error(`Unknown brand asset: ${key}`);
  }
  return officialBrandAssetPath(path);
}

export function brandAbsoluteUrl(path, site = BRAND_SITE) {
  return new URL(officialBrandAssetPath(path), site).href;
}

/** Future content machine entry point. Never invent or replace the logo. */
export function loadContentMachineLogo(variant = 'horizontalPng') {
  return officialBrandAsset(variant);
}

export function assertNoGeneratedLogo(source) {
  const value = String(source || '');
  if (/data:image|base64,|<svg[\s>]|generated[-_ ]logo|ai[-_ ]logo/i.test(value)) {
    throw new Error('AI must not generate, redraw or replace the logo.');
  }
  if (value.startsWith('/') && !isOfficialBrandAsset(value) && /\.(svg|png|ico|webp|jpe?g)$/i.test(value)) {
    throw new Error(`Unofficial brand asset: ${value}`);
  }
  return value;
}
