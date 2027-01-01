/** Website content library. Reads repository files only. Never scrapes the live site. */

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBrandConfig } from './brand-config.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const LANGS = ['nl', 'en', 'de'];
const SITE = loadBrandConfig().siteUrl.replace(/\/$/, '');

const AUTHORITY_PATHS = Object.freeze({
  home: '/',
  camping: '/camping',
  hotel: '/hotels-bb',
  private: '/particuliere-verhuur',
  host: '/gastgezin',
  group: '/groepsverblijf',
  bereikbaarheid: '/gids/bereikbaarheid',
  kosten: '/gids/kosten',
  'last-minute': '/gids/last-minute',
  bronnen: '/gids/bronnen',
  overnachten: '/gids/overnachten',
});

const PAGE_PATHS = Object.freeze({
  faq: '/faq',
  camping: '/camping',
  'hotels-bb': '/hotels-bb',
  'particuliere-verhuur': '/particuliere-verhuur',
  'over-ons': '/over-ons',
  blarenzorg: '/blarenzorg',
  'gids-wanneer-boeken': '/gids/wanneer-boeken',
  'gids-internationale-lopers': '/gids/internationale-lopers',
  contact: '/contact',
  privacy: '/privacy',
});

const SKIP_SOCIAL = new Set(['privacy', 'contact']);

function hashText(value) {
  return createHash('sha256').update(value).digest('hex');
}

function localizedPath(path, lang) {
  if (lang === 'nl') return path;
  if (path === '/') return `/${lang}/`;
  return `/${lang}${path}`;
}

function plain(value) {
  return String(value || '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#|*_`>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const TITLE_KEYS = new Set(['titel', 'paginaTitel', 'h1', 'seoBeschrijving', 'naam']);

function collectLocalized(node, lang, bag, key = '') {
  if (!node || typeof node !== 'object') return;
  if (TITLE_KEYS.has(key)) return;
  if (typeof node[lang] === 'string') bag.push(node[lang]);
  for (const [childKey, value] of Object.entries(node)) {
    if (value && typeof value === 'object') collectLocalized(value, lang, bag, childKey);
  }
}

function record({ id, file, url, lang, title, topic, body, mtime, socialEligible }) {
  const text = plain(body);
  return {
    sourceId: id,
    sourceType: 'website',
    category: 'website',
    file,
    url: `${SITE}${url}`,
    path: url,
    language: lang,
    title: plain(title),
    topic,
    updatedAt: mtime,
    extractedAt: new Date().toISOString(),
    contentHash: hashText(text),
    validUntil: null,
    verificationStatus: 'website_source_unverified_freshness',
    socialEligible,
    text,
  };
}

function readJsonFile(path) {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8'));
}

function listJsonFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((filename) => filename.endsWith('.json'));
}

export function inventoryWebsiteContent(root = ROOT) {
  const items = [];
  const authorityFile = join(root, 'src/data/authority.json');
  const authority = readJsonFile(authorityFile);
  if (authority) {
    const authorityMtime = statSync(authorityFile).mtime.toISOString();
    for (const [key, page] of Object.entries(authority.pages || {})) {
      const path = AUTHORITY_PATHS[key] || `/${key}`;
      for (const lang of LANGS) {
        const localized = page[lang];
        if (!localized?.body) continue;
        items.push(record({
          id: `website:authority:${key}:${lang}`,
          file: 'src/data/authority.json',
          url: localizedPath(path, lang),
          lang,
          title: localized.title || key,
          topic: key,
          body: localized.body,
          mtime: authorityMtime,
          socialEligible: true,
        }));
      }
    }
  }

  for (const filename of listJsonFiles(join(root, 'src/data/pages'))) {
    const key = filename.replace(/\.json$/, '');
    const file = `src/data/pages/${filename}`;
    const full = join(root, file);
    const json = readJsonFile(full);
    if (!json) continue;
    const mtime = statSync(full).mtime.toISOString();
    const path = PAGE_PATHS[key] || `/${key}`;
    for (const lang of LANGS) {
      const bag = [];
      collectLocalized(json, lang, bag);
      if (!bag.length) continue;
      items.push(record({
        id: `website:page:${key}:${lang}`,
        file,
        url: localizedPath(path, lang),
        lang,
        title: json.titel?.[lang] || json.h1?.[lang] || key,
        topic: key,
        body: bag.join(' '),
        mtime,
        socialEligible: !SKIP_SOCIAL.has(key),
      }));
    }
  }

  for (const filename of listJsonFiles(join(root, 'src/data/gebieden'))) {
    const file = `src/data/gebieden/${filename}`;
    const full = join(root, file);
    const json = readJsonFile(full);
    if (!json) continue;
    const mtime = statSync(full).mtime.toISOString();
    const slug = json.slug || filename.replace(/\.json$/, '');
    for (const lang of LANGS) {
      const bag = [];
      collectLocalized(json, lang, bag);
      if (!bag.length) continue;
      items.push(record({
        id: `website:gebied:${slug}:${lang}`,
        file,
        url: localizedPath(`/gebied/${slug}`, lang),
        lang,
        title: json.titel?.[lang] || json.naam || slug,
        topic: `gebied-${slug}`,
        body: bag.join(' '),
        mtime,
        socialEligible: true,
      }));
    }
  }

  return items;
}

const PRICE = /€\s?\d+|\b\d+\s?(euro|eur)\b|\b(prijs|prijzen|tarief|korting|goedkoop|price|prices|cheap|discount|preis|preise|günstig|rabatt|kost)\b/i;
const AVAILABILITY = /\b(beschikbaar\w*|volgeboekt\w*|uitverkocht|vol zitten|nog plek|available|availability|sold out|fully booked|verfügbar|ausgebucht)\b/i;
const TIME = /\b(20\d{2}|januari|februari|maart|april|mei|juni|juli|augustus|january|february|march|may|june|july|august|januar|februar|märz|mai)\b/i;
const COMMERCIAL = /\b(beste|goedkoop|goedkoper|goedkoopste|nummer 1|garantie|best price|cheap|cheaper|cheapest|guaranteed|beste preis|günstig|günstiger)\b/i;

export function assessWebsiteText(text) {
  const warnings = [];
  const sentences = String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean);
  const kept = [];
  for (const sentence of sentences) {
    if (PRICE.test(sentence) || AVAILABILITY.test(sentence) || COMMERCIAL.test(sentence)) {
      warnings.push('Commerciële of tijdsgevoelige claim weggelaten; controleer de bron.');
      continue;
    }
    kept.push(sentence);
    if (TIME.test(sentence)) warnings.push('Tijdsgevoelige datum of periode; controleer actualiteit.');
  }
  return {
    text: kept.join(' ').trim(),
    warnings: [...new Set(warnings)],
    timeSensitive: warnings.length > 0,
  };
}

export const ANGLES = Object.freeze([
  { id: 'checklist', audience: 'walker', lead: 'Waar let je op bij het zoeken naar een overnachting?' },
  { id: 'start-early', audience: 'walker', lead: 'Waarom vroeg beginnen met zoeken verstandig kan zijn.' },
  { id: 'stay-types', audience: 'walker', lead: 'Welke soorten accommodaties kun je overwegen?' },
  { id: 'providers', audience: 'provider', lead: 'Hoe kunnen verhuurders hun accommodatie aanbieden?' },
  { id: 'choosing', audience: 'walker', lead: 'Welke informatie helpt bij het kiezen van een verblijf?' },
]);

function providerTopic(topic) {
  return /private|host|particuliere|aanbieden|verhuur|over-ons/.test(topic);
}

function angleFor(topic, audience) {
  if (audience === 'provider' || providerTopic(topic)) return ANGLES.find((item) => item.id === 'providers');
  if (/faq|wanneer|boeken|last-minute/.test(topic)) return ANGLES.find((item) => item.id === 'start-early');
  if (/camping|hotel|group|gast|verblijf/.test(topic)) return ANGLES.find((item) => item.id === 'stay-types');
  if (/gebied/.test(topic)) return ANGLES.find((item) => item.id === 'choosing');
  return ANGLES.find((item) => item.id === 'checklist');
}

function completeExcerpt(text, max = 280) {
  const sentences = String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean);
  let out = '';
  for (const sentence of sentences) {
    const next = out ? `${out} ${sentence}` : sentence;
    if (next.length > max) break;
    out = next;
  }
  return out;
}

export function pickWebsiteBriefs(library, { language = 'nl', used = [], count = 10, audiencePlan = [] } = {}) {
  const usedKeys = new Set(used.map((row) => `${row.sourceId}:${row.angle}`));
  const usedTopics = new Map();
  for (const row of used) usedTopics.set(row.topic, (usedTopics.get(row.topic) || 0) + 1);
  const candidates = library
    .filter((item) => item.socialEligible && item.language === language && item.text.length > 80)
    .sort((a, b) => (usedTopics.get(a.topic) || 0) - (usedTopics.get(b.topic) || 0) || a.topic.localeCompare(b.topic));
  const providerCandidates = candidates.filter((item) => providerTopic(item.topic));
  const walkerCandidates = candidates.filter((item) => !providerTopic(item.topic));
  const briefs = [];
  let cursor = 0;
  const limit = Math.max(1, candidates.length * ANGLES.length);
  while (briefs.length < count && cursor < limit) {
    const wanted = audiencePlan[briefs.length] || 'walker';
    const pool = wanted === 'provider' && providerCandidates.length ? providerCandidates : walkerCandidates;
    const source = pool[cursor % pool.length];
    const chosen = angleFor(source.topic, wanted);
    cursor += 1;
    const key = `${source.sourceId}:${chosen.id}`;
    if (usedKeys.has(key) && briefs.length < Math.min(count, pool.length)) continue;
    const assessed = assessWebsiteText(source.text);
    const excerpt = completeExcerpt(assessed.text);
    if (!excerpt) continue;
    usedKeys.add(key);
    briefs.push({
      source,
      angle: chosen,
      audience: chosen.audience,
      body: `${chosen.lead} ${excerpt}`,
      warnings: assessed.warnings,
    });
  }
  return briefs;
}

export function syncContentLibrary(state, library = inventoryWebsiteContent()) {
  const previous = new Map((state.contentLibrary || []).map((item) => [item.sourceId, item]));
  const changed = [];
  for (const item of library) {
    const old = previous.get(item.sourceId);
    if (old && old.contentHash !== item.contentHash) changed.push(item.sourceId);
  }
  state.contentLibrary = library;
  state.contentSyncedAt = new Date().toISOString();
  if (!changed.length) return { changed, stalePosts: [] };
  const stalePosts = [];
  for (const post of state.posts) {
    const sourceIds = (post.sources || []).map((source) => source.sourceId).filter(Boolean);
    if (!sourceIds.some((id) => changed.includes(id))) continue;
    post.staleSource = true;
    post.warnings = [...new Set([...(post.warnings || []), 'Websitebron is gewijzigd; opnieuw controleren.'])];
    if (['approved', 'scheduled'].includes(post.status)) {
      post.status = 'pending_review';
      post.scheduledAt = null;
      post.approvedContentVersion = null;
      post.history = post.history || [];
      post.history.push({ at: new Date().toISOString(), actor: 'system', action: 'approval_invalidated_source_change' });
    }
    stalePosts.push(post.id);
  }
  return { changed, stalePosts };
}
