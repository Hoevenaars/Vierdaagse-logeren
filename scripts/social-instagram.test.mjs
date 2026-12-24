import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { INSTAGRAM_ACCOUNT } from '../src/lib/social-accounts.mjs';
import {
  buildInstagramPublishCalls,
  exchangeInstagramCode,
  instagramAuthorizeUrl,
  issueInstagramOAuthState,
  publicInstagramStatus,
  verifyInstagramOAuthState,
  writeStoredInstagramConnection,
} from '../packages/social-engine/src/instagram.mjs';
import { publishInstagramImage, instagramCredentials } from '../packages/social-engine/src/instagram.mjs';
import { emptyState, publishDue } from '../packages/social-engine/src/engine.mjs';

// Tests must not consume real Preview credentials.
delete process.env.META_UNIFIED_ACCESS_TOKEN;

test('public Instagram profile is vierdaagselogeren', () => {
  assert.equal(INSTAGRAM_ACCOUNT.username, 'vierdaagselogeren');
  assert.equal(INSTAGRAM_ACCOUNT.url, 'https://www.instagram.com/vierdaagselogeren/');
});

test('connection status never exposes a token', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-ig-'));
  process.env.INSTAGRAM_CONNECTION_PATH = join(dir, 'instagram-connection.json');
  delete process.env.INSTAGRAM_ACCESS_TOKEN;
  delete process.env.INSTAGRAM_USER_ID;
  writeStoredInstagramConnection({ userId: '1789', accessToken: 'secret-token', source: 'oauth' });
  const status = publicInstagramStatus();
  assert.equal(status.connected, true);
  assert.equal(status.username, 'vierdaagselogeren');
  assert.equal(status.userId, '1789');
  assert.equal(JSON.stringify(status).includes('secret-token'), false);
});

test('OAuth state is signed and Instagram calls target the professional account', () => {
  process.env.INSTAGRAM_APP_ID = '123456';
  process.env.INSTAGRAM_APP_SECRET = 'app-secret';
  const state = issueInstagramOAuthState();
  assert.equal(verifyInstagramOAuthState(state), true);
  assert.equal(verifyInstagramOAuthState(state + 'x'), false);
  const url = instagramAuthorizeUrl({
    redirectUri: 'http://127.0.0.1:4177/api/social-instagram-callback',
    state,
  });
  assert.match(url, /instagram\.com\/oauth\/authorize/);
  assert.match(url, /instagram_business_content_publish/);
  const calls = buildInstagramPublishCalls({
    caption: 'Slaapplek bij Nijmegen',
    media: ['https://www.vierdaagselogeren.nl/og-image.png'],
  }, { userId: '1789' });
  assert.equal(calls[0].url, 'https://graph.instagram.com/v25.0/1789/media');
  assert.equal(calls[0].username, 'vierdaagselogeren');
});

test('OAuth exchange stores only the vierdaagselogeren account', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-ig-oauth-'));
  process.env.INSTAGRAM_CONNECTION_PATH = join(dir, 'instagram-connection.json');
  process.env.INSTAGRAM_APP_ID = '123456';
  process.env.INSTAGRAM_APP_SECRET = 'app-secret';
  const fetchImpl = async (input) => {
    const url = String(input);
    if (url.includes('api.instagram.com/oauth/access_token')) {
      return new Response(JSON.stringify({ access_token: 'short', user_id: '1789' }), { status: 200 });
    }
    if (url.includes('/access_token')) {
      return new Response(JSON.stringify({ access_token: 'long', token_type: 'bearer', expires_in: 5184000 }), { status: 200 });
    }
    if (url.includes('/me')) {
      return new Response(JSON.stringify({ id: '1789', username: 'vierdaagselogeren' }), { status: 200 });
    }
    return new Response('no', { status: 404 });
  };
  const status = await exchangeInstagramCode({
    code: 'abc',
    redirectUri: 'http://127.0.0.1:4177/api/social-instagram-callback',
    fetchImpl,
  });
  assert.equal(status.connected, true);
  assert.equal(status.userId, '1789');
});

test('live Instagram publish stays blocked until SOCIAL_LIVE_PUBLISH=1', async () => {
  delete process.env.SOCIAL_LIVE_PUBLISH;
  await assert.rejects(
    () => publishInstagramImage({ imageUrl: 'https://www.vierdaagselogeren.nl/og-image.png', caption: 'Test' }),
    /staat uit/,
  );
});

test('Unified credentials cannot fall back to legacy live publication', async () => {
  process.env.META_UNIFIED_ACCESS_TOKEN = 'fake-unified';
  process.env.SOCIAL_LIVE_PUBLISH = '1';
  process.env.INSTAGRAM_ACCESS_TOKEN = 'fake-legacy';
  process.env.INSTAGRAM_USER_ID = '12345';
  try {
    assert.equal(instagramCredentials(), null);
    await assert.rejects(() => publishDue(emptyState()), /Unified Login-publicatie/);
    await assert.rejects(() => publishInstagramImage({
      imageUrl: 'https://example.test/approved.jpg',
      caption: 'Test',
      fetchImpl: () => assert.fail('Live network blocked'),
    }), /Unified Login-publicatie/);
  } finally {
    delete process.env.META_UNIFIED_ACCESS_TOKEN;
    delete process.env.SOCIAL_LIVE_PUBLISH;
    delete process.env.INSTAGRAM_ACCESS_TOKEN;
    delete process.env.INSTAGRAM_USER_ID;
  }
});
