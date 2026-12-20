import {
  BRAND_ASSETS,
  BRAND_LOGO_ALT,
  officialBrandAsset,
  officialBrandAssetPath,
} from '/brand/brand-assets.mjs';

function setHref(selector, path) {
  const node = document.querySelector(selector);
  if (node) node.setAttribute('href', officialBrandAssetPath(path));
}

setHref('link[rel="icon"][type="image/svg+xml"]', BRAND_ASSETS.faviconSvg);
setHref('link[rel="icon"][sizes="any"]', BRAND_ASSETS.faviconIco);
setHref('link[rel="apple-touch-icon"]', BRAND_ASSETS.appleTouchIcon);

const logo = document.querySelector('[data-brand-logo]');
if (logo instanceof HTMLImageElement) {
  logo.src = officialBrandAsset('horizontalSvg');
  logo.alt = BRAND_LOGO_ALT;
}
