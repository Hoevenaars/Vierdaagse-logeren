/** Central organic-social UTM tagging. First-party hosts only. */

import { loadBrandConfig } from './brand-config.mjs';

const SOURCES = new Set(['instagram', 'facebook']);
const URL_RE = /https?:\/\/[^\s<>"']+/gi;

export function slugUtm(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

function ownedHost(hostname, config) {
  const host = String(hostname || '').toLowerCase();
  return (config.ownedHosts || []).some(item => item.toLowerCase() === host);
}

export function isFirstPartyUrl(href, config = loadBrandConfig()) {
  try {
    const url = new URL(href);
    return (url.protocol === 'https:' || url.protocol === 'http:') && ownedHost(url.hostname, config);
  } catch {
    return false;
  }
}

export function tagSocialUrl(href, { source, content, campaign, config = loadBrandConfig() } = {}) {
  const platform = slugUtm(source);
  if (!SOURCES.has(platform)) throw new Error('Onbekende utm_source.');
  if (!isFirstPartyUrl(href, config)) return href;
  const url = new URL(href);
  const kept = [];
  for (const [key, value] of url.searchParams.entries()) {
    if (!key.toLowerCase().startsWith('utm_')) kept.push([key, value]);
  }
  url.search = '';
  for (const [key, value] of kept) url.searchParams.append(key, value);
  url.searchParams.set('utm_source', platform);
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', slugUtm(campaign || config.utmCampaign) || 'organic_social');
  const taggedContent = slugUtm(content);
  if (taggedContent) url.searchParams.set('utm_content', taggedContent);
  return url.href;
}

export function tagCaptionLinks(caption, options = {}) {
  return String(caption || '').replace(URL_RE, match => {
    const trimmed = match.replace(/[.,;:!?)]+$/g, '');
    const suffix = match.slice(trimmed.length);
    return tagSocialUrl(trimmed, options) + suffix;
  });
}

export function firstPartyDestination(post, config = loadBrandConfig()) {
  const sourceUrl = (post?.sources || []).map(item => item?.url).find(url => isFirstPartyUrl(url, config));
  if (sourceUrl) return sourceUrl;
  if (isFirstPartyUrl(post?.url, config)) return post.url;
  if (!config.siteUrl) return '';
  return config.siteUrl.endsWith('/') ? config.siteUrl : config.siteUrl + '/';
}

export function publicationLinks(post, platform, config = loadBrandConfig()) {
  const destination = firstPartyDestination(post, config);
  if (!destination) {
    return { landingUrl: null, bioUrl: null, storyUrl: null, captionLinks: [], taggedCaption: post?.caption || '' };
  }
  const campaign = config.utmCampaign;
  const landingUrl = tagSocialUrl(destination, { source: platform, campaign, content: post?.id || 'post', config });
  const bioBase = config.siteUrl.endsWith('/') ? config.siteUrl : config.siteUrl + '/';
  const bioUrl = tagSocialUrl(bioBase, { source: platform, campaign, content: 'bio', config });
  const storyUrl = tagSocialUrl(destination, { source: platform, campaign, content: (post?.id || 'post') + '_story', config });
  const taggedCaption = tagCaptionLinks(post?.caption || '', { source: platform, campaign, content: post?.id || 'post', config });
  const captionLinks = [...taggedCaption.matchAll(URL_RE)].map(match => match[0].replace(/[.,;:!?)]+$/g, '')).filter(url => isFirstPartyUrl(url, config));
  return { landingUrl, bioUrl, storyUrl, captionLinks, taggedCaption };
}
