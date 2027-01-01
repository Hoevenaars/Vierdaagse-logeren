import test from 'node:test';
import assert from 'node:assert/strict';
import { loadBrandConfig } from '../packages/social-engine/src/brand-config.mjs';
import { isFirstPartyUrl, publicationLinks, tagCaptionLinks, tagSocialUrl } from '../packages/social-engine/src/utm.mjs';

const vierdaagse = loadBrandConfig({});

test('tags first-party links with organic social UTM and keeps canonical path', () => {
  const tagged = tagSocialUrl('https://www.vierdaagselogeren.nl/campings/?ref=studio#top', {
    source: 'instagram',
    content: 'post-1',
    config: vierdaagse,
  });
  const url = new URL(tagged);
  assert.equal(url.origin, 'https://www.vierdaagselogeren.nl');
  assert.equal(url.pathname, '/campings/');
  assert.equal(url.searchParams.get('ref'), 'studio');
  assert.equal(url.hash, '#top');
  assert.equal(url.searchParams.get('utm_source'), 'instagram');
  assert.equal(url.searchParams.get('utm_medium'), 'social');
  assert.equal(url.searchParams.get('utm_campaign'), 'organic_social');
  assert.equal(url.searchParams.get('utm_content'), 'post_1');
});

test('normalises campaign, replaces old UTM values and stays idempotent', () => {
  const first = tagSocialUrl('https://www.vierdaagselogeren.nl/?utm_source=facebook&utm_medium=paid&keep=1', {
    source: 'Instagram',
    campaign: 'Zomer Campagne',
    content: 'Bio Link',
    config: vierdaagse,
  });
  const second = tagSocialUrl(first, {
    source: 'instagram',
    campaign: 'Zomer Campagne',
    content: 'Bio Link',
    config: vierdaagse,
  });
  assert.equal(first, second);
  const url = new URL(first);
  assert.equal(url.searchParams.get('keep'), '1');
  assert.equal(url.searchParams.get('utm_source'), 'instagram');
  assert.equal(url.searchParams.get('utm_medium'), 'social');
  assert.equal(url.searchParams.get('utm_campaign'), 'zomer_campagne');
  assert.equal(url.searchParams.get('utm_content'), 'bio_link');
});

test('never tags third-party domains, including photo-credit URLs', () => {
  const credit = 'https://example.com/license?utm_source=keep';
  assert.equal(isFirstPartyUrl(credit, vierdaagse), false);
  assert.equal(tagSocialUrl(credit, { source: 'instagram', content: 'post-1', config: vierdaagse }), credit);
  const caption = 'Tekst https://www.vierdaagselogeren.nl/faq. Credit: https://example.com/license';
  const tagged = tagCaptionLinks(caption, { source: 'facebook', content: 'post-2', config: vierdaagse });
  assert.match(tagged, /https:\/\/www\.vierdaagselogeren\.nl\/faq\?utm_source=facebook&utm_medium=social&utm_campaign=organic_social&utm_content=post_2\./);
  assert.match(tagged, /https:\/\/example\.com\/license$/);
});

test('publication history links use the post destination, bio and story variant', () => {
  const post = {
    id: 'abc-123',
    caption: 'Zoek via VierdaagseLogeren.nl.',
    sources: [{ url: 'https://www.vierdaagselogeren.nl/verblijf-zoeken' }],
  };
  const links = publicationLinks(post, 'instagram', vierdaagse);
  assert.equal(new URL(links.landingUrl).searchParams.get('utm_content'), 'abc_123');
  assert.equal(new URL(links.bioUrl).pathname, '/');
  assert.equal(new URL(links.bioUrl).searchParams.get('utm_content'), 'bio');
  assert.equal(new URL(links.storyUrl).searchParams.get('utm_content'), 'abc_123_story');
  assert.equal(links.taggedCaption, post.caption);
  assert.deepEqual(links.captionLinks, []);
});

test('adopter brand tags only its own hosts', () => {
  const kerklicht = loadBrandConfig({ SOCIAL_BRAND_ID: 'kerklicht' });
  const tagged = tagSocialUrl('https://www.kerklicht.nl/tickets', { source: 'facebook', content: 'story', config: kerklicht });
  assert.equal(new URL(tagged).searchParams.get('utm_source'), 'facebook');
  assert.equal(tagSocialUrl('https://www.vierdaagselogeren.nl/', { source: 'facebook', content: 'story', config: kerklicht }), 'https://www.vierdaagselogeren.nl/');
});
