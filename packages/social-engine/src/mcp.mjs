import { createDraft, officialStudioAssets } from './engine.mjs';
import { readState, updateState } from './store.mjs';

const TOOLS = [
  {
    name: 'list_brand_assets',
    description: 'Lijst officiële Vierdaagse-merkbestanden. Alleen allowlist-paden.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'list_posts',
    description: 'Toon concepten en posts. Publiceren en goedkeuren blijven bij de eigenaar.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'list_batches',
    description: 'Toon batches. Goedkeuren en publiceren blijven bij de eigenaar.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'create_draft',
    description: 'Maak een conceptpost. Kan niet goedkeuren, inplannen of publiceren.',
    inputSchema: {
      type: 'object',
      required: ['caption', 'platforms'],
      properties: {
        caption: { type: 'string' },
        platforms: { type: 'array', items: { type: 'string', enum: ['facebook', 'instagram'] } },
        media: { type: 'array', items: { type: 'string' } },
        ideaId: { type: 'string' },
      },
    },
  },
];

function result(id, payload) {
  return { jsonrpc: '2.0', id, result: payload };
}

function error(id, message) {
  return { jsonrpc: '2.0', id, error: { code: -32000, message } };
}

export async function handleMcp(body) {
  const id = body?.id ?? null;
  const method = body?.method;
  if (method === 'initialize') {
    return result(id, {
      protocolVersion: '2024-11-05',
      serverInfo: { name: 'vierdaagse-social-engine', version: '0.1.0' },
      capabilities: { tools: {} },
    });
  }
  if (method === 'tools/list' || method === 'ping') {
    return method === 'ping' ? result(id, {}) : result(id, { tools: TOOLS });
  }
  if (method !== 'tools/call') return error(id, 'Onbekende MCP-methode.');
  const name = body?.params?.name;
  const args = body?.params?.arguments || {};
  try {
    if (name === 'list_brand_assets') {
      return result(id, { content: [{ type: 'text', text: JSON.stringify(officialStudioAssets()) }] });
    }
    if (name === 'list_posts') {
      const state = readState();
      return result(id, { content: [{ type: 'text', text: JSON.stringify({ ideas: state.ideas, posts: state.posts, batches: state.batches }) }] });
    }
    if (name === 'list_batches') {
      const state = readState();
      return result(id, { content: [{ type: 'text', text: JSON.stringify(state.batches) }] });
    }
    if (name === 'create_draft') {
      const post = await updateState((state) => createDraft(state, args, 'cursor'));
      return result(id, { content: [{ type: 'text', text: JSON.stringify(post) }] });
    }
    return error(id, 'Onbekende tool. Goedkeuren en publiceren zijn geen agent-tools.');
  } catch (err) {
    return error(id, err instanceof Error ? err.message : 'MCP-fout');
  }
}
