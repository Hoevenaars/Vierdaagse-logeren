import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CAMPAIGN_END_ISO,
  KERKLICHT_SEED,
  campaignIsActive,
  campaignStats,
  publicCampaign,
  publicCampaignsForPlacement,
  sanitizeCampaignInput,
} from '../src/lib/partner-campaigns.mjs';
import campaignsApi from '../api/partner-campaigns.ts';
import eventApi from '../api/partner-campaign-event.ts';
import { listCampaigns, publicCampaigns, recordCampaignHit } from '../src/lib/partner-campaign-store.mjs';
import { resetRateLimit } from '../src/lib/signup-guard.mjs';

test('Kerklicht-campagne is actief tot 14 februari 2027 23:59 Nederlandse tijd en daarna niet meer', () => {
  assert.equal(campaignIsActive(KERKLICHT_SEED, new Date('2026-12-27T22:00:00.000Z')), true);
  assert.equal(campaignIsActive(KERKLICHT_SEED, new Date(CAMPAIGN_END_ISO)), true);
  assert.equal(campaignIsActive(KERKLICHT_SEED, new Date('2027-02-14T23:00:00.000Z')), false);
  assert.equal(campaignIsActive({ ...KERKLICHT_SEED, enabled: false }, new Date('2026-12-27T22:00:00.000Z')), false);
});

test('homepage en bevestiging tonen de afgesproken teksten en UTM-links', () => {
  const home = publicCampaign(KERKLICHT_SEED, 'homepage', new Date('2026-12-27T12:00:00.000Z'));
  const confirm = publicCampaign(KERKLICHT_SEED, 'confirmation', new Date('2026-12-27T12:00:00.000Z'));
  assert.equal(home.label, 'Beleving in de regio');
  assert.equal(home.title, 'Dit wil ik met jou beleven.');
  assert.equal(home.cta, 'Ontdek Kerklicht');
  assert.match(home.href, /utm_source=vierdaagselogeren/);
  assert.match(home.href, /utm_content=homepage_banner/);
  assert.equal(confirm.title, 'Ontdek meer in de regio Nijmegen.');
  assert.equal(confirm.cta, 'Bekijk Kerklicht');
  assert.match(confirm.href, /utm_content=confirmation_banner/);
  assert.equal(publicCampaignsForPlacement([KERKLICHT_SEED], 'homepage', new Date('2027-02-15T00:00:00.000Z')).length, 0);
});

test('beheer accepteert alleen veilige https-links en lokale afbeeldingen', () => {
  const ok = sanitizeCampaignInput({
    id: 'partner-demo',
    name: 'Partner demo',
    title: 'Titel',
    cta_text: 'Bekijk',
    destination_url: 'https://example.com/aanbod',
    image_path: '/partner-campaigns/kerklicht-kaarslicht.webp',
    placement_homepage: true,
    enabled: true,
  });
  assert.equal(ok.id, 'partner-demo');
  assert.equal(sanitizeCampaignInput({ ...ok, destination_url: 'javascript:alert(1)' }), null);
  assert.equal(sanitizeCampaignInput({ ...ok, image_path: 'https://evil.example/x.webp' }), null);
  assert.equal(sanitizeCampaignInput({ ...ok, placement_homepage: false, placement_confirmation: false }), null);
});

test('CTR gebruikt vertoningen en klikken zonder persoonsgegevens', () => {
  const stats = campaignStats({ impressions_homepage: 80, clicks_homepage: 4, impressions_confirmation: 20, clicks_confirmation: 2 });
  assert.equal(stats.impressions, 100);
  assert.equal(stats.clicks, 6);
  assert.equal(stats.ctr, 6);
});

test('publieke campagne-API geeft alleen actieve uitingen terug en de leadflow blijft onaangeroerd', async () => {
  const previous = {
    url: process.env.VIERDAAGSE_DB_URL,
    key: process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY,
    admin: process.env.VIERDAAGSE_ADMIN_DB_KEY,
  };
  delete process.env.VIERDAAGSE_DB_URL;
  delete process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
  delete process.env.VIERDAAGSE_ADMIN_DB_KEY;
  resetRateLimit();
  try {
    const home = await campaignsApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaigns?placement=homepage'));
    assert.equal(home.status, 200);
    const body = await home.json();
    assert.equal(body.source, 'seed');
    assert.equal(body.campaigns[0].title, 'Dit wil ik met jou beleven.');
    assert.match(body.campaigns[0].href, /utm_content=homepage_banner/);
    const confirm = await campaignsApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaigns?placement=confirmation'));
    const confirmBody = await confirm.json();
    assert.match(confirmBody.campaigns[0].href, /utm_content=confirmation_banner/);
    const bad = await campaignsApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaigns?placement=popup'));
    assert.equal(bad.status, 400);
    const tracked = await eventApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaign-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://www.vierdaagselogeren.nl' },
      body: JSON.stringify({ id: 'kerklicht-2027', placement: 'homepage', event: 'impression', email: 'ada@example.com' }),
    }));
    assert.equal(tracked.status, 502);
    assert.equal((await tracked.json()).success, false);
  } finally {
    if (previous.url) process.env.VIERDAAGSE_DB_URL = previous.url; else delete process.env.VIERDAAGSE_DB_URL;
    if (previous.key) process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = previous.key; else delete process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
    if (previous.admin) process.env.VIERDAAGSE_ADMIN_DB_KEY = previous.admin; else delete process.env.VIERDAAGSE_ADMIN_DB_KEY;
  }
  const signup = readFileSync('api/submit-signup.ts', 'utf8');
  assert.doesNotMatch(signup, /partner.campaign|kerklicht/i);
  const admin = readFileSync('public/admin/index.html', 'utf8');
  assert.match(admin, /Partnercampagnes/);
  const homeView = readFileSync('src/components/HomeView.astro', 'utf8');
  assert.match(homeView, /PartnerCampaign placement="homepage"/);
  const form = readFileSync('src/components/WalkerSignup.astro', 'utf8');
  assert.match(form, /PartnerCampaign placement="confirmation"/);
  assert.match(form, /vierdaagseShowConfirmationCampaign/);
  const banner = readFileSync('src/components/PartnerCampaign.astro', 'utf8');
  assert.doesNotMatch(banner, /render\(slot, seed\[placement\]\)/);
  assert.match(banner, /render\(slot, null\)/);
});

test('databasefout toont geen seedbanner en mislukte tellingen zijn geen succes', async () => {
  const previous = {
    url: process.env.VIERDAAGSE_DB_URL,
    key: process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY,
    admin: process.env.VIERDAAGSE_ADMIN_DB_KEY,
    fetch: globalThis.fetch,
  };
  process.env.VIERDAAGSE_DB_URL = 'https://database.example.invalid';
  process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = 'pk_test';
  process.env.VIERDAAGSE_ADMIN_DB_KEY = 'admin_test';
  resetRateLimit();
  try {
    globalThis.fetch = async () => new Response('upstream failed', { status: 500 });
    const listed = await listCampaigns().catch(error => error);
    assert.equal(listed.message, 'campaigns_unavailable');
    const visible = await publicCampaigns('homepage', new Date('2026-12-27T12:00:00.000Z'));
    assert.equal(visible.source, 'database');
    assert.equal(visible.campaigns.length, 0);
    const home = await campaignsApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaigns?placement=homepage'));
    const homeBody = await home.json();
    assert.equal(homeBody.source, 'database');
    assert.deepEqual(homeBody.campaigns, []);

    globalThis.fetch = async () => new Response(JSON.stringify([{ ...{
      id: 'kerklicht-2027',
      enabled: false,
      placement_homepage: true,
      placement_confirmation: true,
      title: 'Dit wil ik met jou beleven.',
      cta_text: 'Ontdek Kerklicht',
      destination_url: 'https://kerklicht.nl/?utm_source=vierdaagselogeren&utm_medium=referral&utm_campaign=kerklicht_2027&utm_content=homepage_banner',
      confirmation_url: 'https://kerklicht.nl/?utm_source=vierdaagselogeren&utm_medium=referral&utm_campaign=kerklicht_2027&utm_content=confirmation_banner',
    } }]), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const disabled = await publicCampaigns('homepage', new Date('2026-12-27T12:00:00.000Z'));
    assert.equal(disabled.source, 'database');
    assert.equal(disabled.campaigns.length, 0);
    const adminListed = await listCampaigns();
    assert.equal(adminListed.source, 'database');

    globalThis.fetch = async () => new Response('false', { status: 200, headers: { 'Content-Type': 'application/json' } });
    assert.equal(await recordCampaignHit('kerklicht-2027', 'homepage', 'impression'), false);
    const failed = await eventApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaign-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://www.vierdaagselogeren.nl' },
      body: JSON.stringify({ id: 'kerklicht-2027', placement: 'homepage', event: 'impression' }),
    }));
    assert.equal(failed.status, 502);
    assert.equal((await failed.json()).success, false);

    globalThis.fetch = async () => new Response('true', { status: 200, headers: { 'Content-Type': 'application/json' } });
    assert.equal(await recordCampaignHit('kerklicht-2027', 'confirmation', 'click'), true);
    const ok = await eventApi(new Request('https://www.vierdaagselogeren.nl/api/partner-campaign-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', origin: 'https://www.vierdaagselogeren.nl' },
      body: JSON.stringify({ id: 'kerklicht-2027', placement: 'confirmation', event: 'click' }),
    }));
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).success, true);
  } finally {
    globalThis.fetch = previous.fetch;
    if (previous.url) process.env.VIERDAAGSE_DB_URL = previous.url; else delete process.env.VIERDAAGSE_DB_URL;
    if (previous.key) process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY = previous.key; else delete process.env.VIERDAAGSE_DB_PUBLISHABLE_KEY;
    if (previous.admin) process.env.VIERDAAGSE_ADMIN_DB_KEY = previous.admin; else delete process.env.VIERDAAGSE_ADMIN_DB_KEY;
  }
});
