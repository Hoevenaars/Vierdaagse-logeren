// Partnercampagnes: herbruikbare, tijdelijke uitingen zonder persoonsgegevens.
// Tellingen zijn geaggregeerd. Er worden geen cookies, bezoekers-ID's of leadgegevens gebruikt.
import { withNormalizedUtm } from './utm.mjs';

export const PLACEMENTS = ['homepage', 'confirmation'];
export const CAMPAIGN_END_ISO = '2027-02-14T22:59:59.000Z'; // 14 februari 2027, 23:59:59 Europe/Amsterdam

export const KERKLICHT_SEED = {
  id: 'kerklicht-2027',
  name: 'Kerklicht 2027',
  image_path: '/partner-campaigns/kerklicht-kaarslicht.webp',
  image_alt: 'Strijkkwartet bij kaarslicht tijdens Kerklicht in het Kerkje van Persingen',
  label: 'Beleving in de regio',
  title: 'Dit wil ik met jou beleven.',
  description: 'Duizenden kaarsen, live muziek en een bijzondere avond in het historische Kerkje van Persingen.',
  date_label: '12, 13 & 14 februari 2027',
  cta_text: 'Ontdek Kerklicht',
  destination_url: 'https://kerklicht.nl/?utm_source=vierdaagselogeren&utm_medium=referral&utm_campaign=kerklicht_2027&utm_content=homepage_banner',
  confirmation_title: 'Ontdek meer in de regio Nijmegen.',
  confirmation_description: 'Beleef samen een bijzondere avond tijdens Kerklicht. Een intiem kaarslichtconcert in het historische Kerkje van Persingen.',
  confirmation_cta: 'Bekijk Kerklicht',
  confirmation_url: 'https://kerklicht.nl/?utm_source=vierdaagselogeren&utm_medium=referral&utm_campaign=kerklicht_2027&utm_content=confirmation_banner',
  starts_at: null,
  ends_at: CAMPAIGN_END_ISO,
  placement_homepage: true,
  placement_confirmation: true,
  enabled: true,
  impressions_homepage: 0,
  clicks_homepage: 0,
  impressions_confirmation: 0,
  clicks_confirmation: 0,
};

const ID = /^[a-z0-9][a-z0-9-]{1,62}$/;
const IMAGE = /^\/[a-zA-Z0-9/_.,-]+\.(?:webp|jpg|jpeg|png)$/;
const TEXT = (value, max) => typeof value === 'string' ? value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, max) : '';

export function amsterdamNow(now = new Date()) {
  return now instanceof Date ? now : new Date(now);
}

export function campaignIsActive(campaign, now = new Date()) {
  if (!campaign || campaign.enabled !== true) return false;
  const time = amsterdamNow(now).getTime();
  if (!Number.isFinite(time)) return false;
  if (campaign.starts_at) {
    const start = Date.parse(campaign.starts_at);
    if (!Number.isFinite(start) || time < start) return false;
  }
  if (campaign.ends_at) {
    const end = Date.parse(campaign.ends_at);
    if (!Number.isFinite(end) || time > end) return false;
  }
  return true;
}

export function placementEnabled(campaign, placement) {
  if (placement === 'homepage') return campaign?.placement_homepage === true;
  if (placement === 'confirmation') return campaign?.placement_confirmation === true;
  return false;
}

export function clickThroughRate(clicks, impressions) {
  const shown = Number(impressions) || 0;
  const tapped = Number(clicks) || 0;
  if (shown <= 0) return tapped > 0 ? null : 0;
  return Math.round((tapped / shown) * 1000) / 10;
}

export function safeImagePath(value) {
  const path = TEXT(value, 180);
  if (!path || path.includes('..') || path.includes('//') || !IMAGE.test(path)) return null;
  return path;
}

export function safeDestination(value) {
  const raw = TEXT(value, 500);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    return withNormalizedUtm(url.href) || url.href;
  } catch {
    return null;
  }
}

export function publicCampaign(campaign, placement, now = new Date()) {
  if (!campaignIsActive(campaign, now) || !placementEnabled(campaign, placement)) return null;
  const confirmation = placement === 'confirmation';
  const title = TEXT(confirmation ? (campaign.confirmation_title || campaign.title) : campaign.title, 120);
  const description = TEXT(confirmation ? (campaign.confirmation_description || campaign.description) : campaign.description, 400);
  const cta = TEXT(confirmation ? (campaign.confirmation_cta || campaign.cta_text) : campaign.cta_text, 60);
  const href = safeDestination(confirmation ? (campaign.confirmation_url || campaign.destination_url) : campaign.destination_url);
  const image = safeImagePath(campaign.image_path);
  if (!title || !cta || !href) return null;
  return {
    id: String(campaign.id),
    placement,
    name: TEXT(campaign.name, 80),
    label: confirmation ? '' : TEXT(campaign.label, 60),
    title,
    description,
    dateLabel: confirmation ? '' : TEXT(campaign.date_label, 80),
    cta,
    href,
    image,
    imageAlt: TEXT(campaign.image_alt, 140) || TEXT(campaign.name, 80),
    endsAt: campaign.ends_at || null,
  };
}

export function selectPublicCampaigns(campaigns, placement, now = new Date()) {
  if (!PLACEMENTS.includes(placement) || !Array.isArray(campaigns)) return [];
  return campaigns.map(campaign => publicCampaign({ ...campaign, enabled: campaign.enabled === true }, placement))
    .filter(Boolean)
    .filter(item => campaignIsActive({ enabled: true, starts_at: null, ends_at: item.endsAt }, now));
}

export function seedCampaigns(now = new Date()) {
  return campaignIsActive(KERKLICHT_SEED, now) ? [KERKLICHT_SEED] : [];
}

export function sanitizeCampaignInput(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const next = {};
  const take = (key, value) => { if (value !== undefined) next[key] = value; };
  if (!partial || input.id !== undefined) {
    const id = TEXT(input.id, 64).toLowerCase();
    if (!ID.test(id)) return null;
    next.id = id;
  }
  if (!partial || input.name !== undefined) {
    const name = TEXT(input.name, 80);
    if (!name) return null;
    next.name = name;
  }
  if (!partial || input.image_path !== undefined) {
    const image = input.image_path ? safeImagePath(input.image_path) : '';
    if (input.image_path && !image) return null;
    take('image_path', image || null);
  }
  if (!partial || input.image_alt !== undefined) take('image_alt', TEXT(input.image_alt, 140) || null);
  if (!partial || input.label !== undefined) take('label', TEXT(input.label, 60) || null);
  if (!partial || input.title !== undefined) {
    const title = TEXT(input.title, 120);
    if (!partial && !title) return null;
    if (input.title !== undefined && !title) return null;
    take('title', title);
  }
  if (!partial || input.description !== undefined) take('description', TEXT(input.description, 400) || null);
  if (!partial || input.date_label !== undefined) take('date_label', TEXT(input.date_label, 80) || null);
  if (!partial || input.cta_text !== undefined) {
    const cta = TEXT(input.cta_text, 60);
    if (!partial && !cta) return null;
    if (input.cta_text !== undefined && !cta) return null;
    take('cta_text', cta);
  }
  if (!partial || input.destination_url !== undefined) {
    const href = safeDestination(input.destination_url);
    if (!href) return null;
    next.destination_url = href;
  }
  for (const key of ['confirmation_title', 'confirmation_cta']) {
    if (!partial || input[key] !== undefined) take(key, TEXT(input[key], key.endsWith('cta') ? 60 : 120) || null);
  }
  if (!partial || input.confirmation_description !== undefined) take('confirmation_description', TEXT(input.confirmation_description, 400) || null);
  if (!partial || input.confirmation_url !== undefined) {
    if (input.confirmation_url) {
      const href = safeDestination(input.confirmation_url);
      if (!href) return null;
      next.confirmation_url = href;
    } else take('confirmation_url', null);
  }
  for (const key of ['starts_at', 'ends_at']) {
    if (!partial || input[key] !== undefined) {
      if (input[key] == null || input[key] === '') take(key, null);
      else {
        const stamp = Date.parse(input[key]);
        if (!Number.isFinite(stamp)) return null;
        next[key] = new Date(stamp).toISOString();
      }
    }
  }
  for (const key of ['placement_homepage', 'placement_confirmation', 'enabled']) {
    if (!partial || input[key] !== undefined) next[key] = input[key] === true;
  }
  if (!partial && next.placement_homepage !== true && next.placement_confirmation !== true) return null;
  if (next.starts_at && next.ends_at && Date.parse(next.starts_at) > Date.parse(next.ends_at)) return null;
  return next;
}

export function campaignStats(campaign) {
  const impressions = (Number(campaign.impressions_homepage) || 0) + (Number(campaign.impressions_confirmation) || 0);
  const clicks = (Number(campaign.clicks_homepage) || 0) + (Number(campaign.clicks_confirmation) || 0);
  return {
    impressions_homepage: Number(campaign.impressions_homepage) || 0,
    clicks_homepage: Number(campaign.clicks_homepage) || 0,
    impressions_confirmation: Number(campaign.impressions_confirmation) || 0,
    clicks_confirmation: Number(campaign.clicks_confirmation) || 0,
    impressions,
    clicks,
    ctr: clickThroughRate(clicks, impressions),
    ctr_homepage: clickThroughRate(campaign.clicks_homepage, campaign.impressions_homepage),
    ctr_confirmation: clickThroughRate(campaign.clicks_confirmation, campaign.impressions_confirmation),
  };
}

export function publicCampaignsForPlacement(campaigns, placement, now = new Date()) {
  return (Array.isArray(campaigns) ? campaigns : [])
    .map(campaign => publicCampaign(campaign, placement, now))
    .filter(Boolean);
}
