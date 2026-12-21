#!/usr/bin/env node
/** Local €0 studio. Binds to loopback only. Talks to Instagram only after the owner starts a connection. */

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import studio from '../api/social-studio.ts';
import mcp from '../api/social-mcp.ts';
import cron from '../api/social-cron.ts';
import media from '../api/social-media.ts';
import instagramAuth from '../api/social-instagram-auth.ts';
import instagramCallback from '../api/social-instagram-callback.ts';

process.env.SOCIAL_STUDIO_LOCAL = '1';
process.env.SOCIAL_STORE_PATH ||= fileURLToPath(new URL('../.data/social-studio.json', import.meta.url));

const root = fileURLToPath(new URL('../public', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mjs': 'text/javascript; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

function wrap(handler) {
  return async (req, res, body, query = {}) => {
    const fake = {
      statusCode: 200,
      headers: {},
      setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
      status(code) { this.statusCode = code; return this; },
      json(payload) {
        send(res, this.statusCode, JSON.stringify(payload), { 'content-type': 'application/json; charset=utf-8', ...this.headers });
        return this;
      },
      end(payload) { send(res, this.statusCode, payload || '', this.headers); return this; },
      redirect(code, location) {
        this.statusCode = code;
        this.headers.location = location;
        send(res, code, '', this.headers);
        return this;
      },
    };
    req.body = body;
    req.query = query;
    await handler(req, fake);
  };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1:4177');
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks);
  const contentType = String(req.headers['content-type'] || '');
  let body = raw;
  if (!contentType.includes('multipart/form-data')) {
    const text = raw.toString('utf8');
    body = {};
    if (text) {
      try { body = JSON.parse(text); } catch { body = {}; }
    }
  }

  const query = Object.fromEntries(url.searchParams.entries());
  const apiPath = url.pathname.replace(/\/$/, '');
  if (apiPath === '/api/social-studio') return wrap(studio)(req, res, body, query);
  if (apiPath === '/api/social-mcp') return wrap(mcp)(req, res, body, query);
  if (apiPath === '/api/social-cron') return wrap(cron)(req, res, body, query);
  if (apiPath === '/api/social-media') return wrap(media)(req, res, body, query);
  if (apiPath === '/api/social-instagram-auth') return wrap(instagramAuth)(req, res, body, query);
  if (apiPath === '/api/social-instagram-callback') return wrap(instagramCallback)(req, res, body, query);

  let file = url.pathname === '/studio' || url.pathname === '/studio/' ? '/studio/index.html'
    : url.pathname === '/admin' || url.pathname === '/admin/' ? '/admin/index.html'
    : url.pathname;
  const path = join(root, file);
  if (!path.startsWith(root) || !existsSync(path)) return send(res, 404, 'Niet gevonden');
  send(res, 200, readFileSync(path), { 'content-type': types[extname(path)] || 'application/octet-stream' });
});

server.listen(4177, '127.0.0.1', () => {
  console.log('Social studio: http://127.0.0.1:4177/studio/');
});
