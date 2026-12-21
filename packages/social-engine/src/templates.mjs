export const TEMPLATE_VERSION = 'v2.2.0';

export const TEMPLATES = Object.freeze({
  'walker-instagram-portrait': { kind: 'walker', audience: 'walker', platform: 'instagram', width: 1080, height: 1350, version: TEMPLATE_VERSION },
  'walker-square': { kind: 'walker', audience: 'walker', platform: 'instagram', width: 1080, height: 1080, version: TEMPLATE_VERSION },
  'walker-facebook-feed': { kind: 'walker', audience: 'walker', platform: 'facebook', width: 1200, height: 630, version: TEMPLATE_VERSION },
  'provider-instagram-portrait': { kind: 'provider', audience: 'provider', platform: 'instagram', width: 1080, height: 1350, version: TEMPLATE_VERSION },
  'provider-square': { kind: 'provider', audience: 'provider', platform: 'instagram', width: 1080, height: 1080, version: TEMPLATE_VERSION },
  'provider-facebook-feed': { kind: 'provider', audience: 'provider', platform: 'facebook', width: 1200, height: 630, version: TEMPLATE_VERSION },
  'informative-instagram-portrait': { kind: 'informative', audience: 'informative', platform: 'instagram', width: 1080, height: 1350, version: TEMPLATE_VERSION },
  'informative-square': { kind: 'informative', audience: 'informative', platform: 'instagram', width: 1080, height: 1080, version: TEMPLATE_VERSION },
  'informative-facebook-feed': { kind: 'informative', audience: 'informative', platform: 'facebook', width: 1200, height: 630, version: TEMPLATE_VERSION },
});

export function templateFor(audience, platform, format = 'portrait', variant = 'cinematic') {
  const kind = audience === 'provider' ? 'provider' : audience === 'informative' ? 'informative' : 'walker';
  const base = platform === 'facebook'
    ? TEMPLATES[`${kind}-facebook-feed`]
    : format === 'square'
      ? TEMPLATES[`${kind}-square`]
      : TEMPLATES[`${kind}-instagram-portrait`];
  return { ...base, variant: variant === 'editorial' ? 'editorial' : 'cinematic' };
}
