import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  approvePost,
  createDraft,
  createIdea,
  emptyState,
  publishDue,
  schedulePost,
  submitForReview,
} from '../packages/social-engine/src/engine.mjs';
import { handleMcp } from '../packages/social-engine/src/mcp.mjs';
import { readState, storePath, writeState } from '../packages/social-engine/src/store.mjs';

test('studio store uses a writable path on Vercel', () => {
  const previousStore = process.env.SOCIAL_STORE_PATH;
  const previousVercel = process.env.VERCEL;
  delete process.env.SOCIAL_STORE_PATH;
  process.env.VERCEL = '1';
  try {
    assert.equal(storePath(), '/tmp/vl-social-studio.json');
  } finally {
    if (previousStore === undefined) delete process.env.SOCIAL_STORE_PATH;
    else process.env.SOCIAL_STORE_PATH = previousStore;
    if (previousVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = previousVercel;
  }
});

test('ideas and drafts stay on the official brand allowlist', () => {
  const state = emptyState();
  const idea = createIdea(state, { title: 'Vierdaagse-week', notes: 'Alleen officiële bestanden' });
  const post = createDraft(state, {
    ideaId: idea.id,
    caption: 'Slaapplekken rond Nijmegen',
    platforms: ['facebook', 'instagram'],
    media: ['/brand/logo-horizontal.png'],
  });
  assert.equal(post.status, 'draft');
  assert.equal(post.media[0], '/brand/logo-horizontal.png');
  assert.throws(() => createDraft(state, {
    caption: 'Fout beeld',
    platforms: ['facebook'],
    media: ['/generated/logo.png'],
  }), /Unofficial brand asset|AI must not generate/);
});

test('approval gate blocks schedule and simulated publish until the owner approves', async () => {
  const state = emptyState();
  const post = createDraft(state, {
    caption: 'Concept voor Instagram',
    platforms: ['instagram'],
    media: ['/og-image.png'],
  });
  assert.throws(() => schedulePost(state, post.id, new Date().toISOString()), /Eerst goedkeuren/);
  submitForReview(state, post.id);
  assert.throws(() => approvePost(state, post.id, 'cursor'), /Alleen de eigenaar/);
  approvePost(state, post.id, 'owner', 'Akkoord');
  schedulePost(state, post.id, new Date(Date.now() - 1000).toISOString(), 'owner');
  const results = await publishDue(state, new Date(), 'owner');
  assert.equal(results.length, 1);
  assert.equal(results[0].live, false);
  assert.equal(results[0].mode, 'simulated');
  assert.equal(state.posts[0].status, 'published_simulated');
  assert.ok(results[0].calls.every((call) => call.live === false));
  assert.ok(results[0].calls.some((call) => call.url.includes('graph.instagram.com')));
  assert.equal(results[0].instagram, 'vierdaagselogeren');
});

test('MCP can create a draft but cannot approve or publish', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'vl-social-'));
  process.env.SOCIAL_STORE_PATH = join(dir, 'store.json');
  writeState(emptyState());
  const listed = await handleMcp({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  assert.equal(listed.result.tools.some((tool) => tool.name === 'create_draft'), true);
  assert.equal(listed.result.tools.some((tool) => tool.name === 'approve_post'), false);
  const created = await handleMcp({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'create_draft',
      arguments: {
        caption: 'Cursor-concept',
        platforms: ['facebook'],
        media: ['/brand/logo-horizontal.png'],
      },
    },
  });
  assert.match(created.result.content[0].text, /Cursor-concept/);
  const denied = await handleMcp({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'approve_post', arguments: {} },
  });
  assert.match(denied.error.message, /geen agent-tools/);
  assert.equal(readState().posts[0].status, 'draft');
});
