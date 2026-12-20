export const TEMPLATE_VERSION = 'v1.2.0';

export const TEMPLATES = Object.freeze({
  'walker-instagram-portrait': { audience: 'walker', platform: 'instagram', width: 1080, height: 1350, version: TEMPLATE_VERSION },
  'walker-square': { audience: 'walker', platform: 'instagram', width: 1080, height: 1080, version: TEMPLATE_VERSION },
  'walker-facebook-feed': { audience: 'walker', platform: 'facebook', width: 1200, height: 630, version: TEMPLATE_VERSION },
  'provider-instagram-portrait': { audience: 'provider', platform: 'instagram', width: 1080, height: 1350, version: TEMPLATE_VERSION },
  'provider-square': { audience: 'provider', platform: 'instagram', width: 1080, height: 1080, version: TEMPLATE_VERSION },
  'provider-facebook-feed': { audience: 'provider', platform: 'facebook', width: 1200, height: 630, version: TEMPLATE_VERSION },
});

export function templateFor(audience, platform) {
  if (audience === 'provider' && platform === 'facebook') return TEMPLATES['provider-facebook-feed'];
  if (audience === 'provider') return TEMPLATES['provider-instagram-portrait'];
  if (platform === 'facebook') return TEMPLATES['walker-facebook-feed'];
  return TEMPLATES['walker-instagram-portrait'];
}
