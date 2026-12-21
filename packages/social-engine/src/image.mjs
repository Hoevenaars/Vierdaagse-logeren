/** Image probe helpers and the Visual Engine V2 renderer.
 *  Production renders go only through Sharp. There is no bitmap fallback.
 */

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), 8 + data.length);
  return out;
}

export function writePng(path, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  writeFileSync(path, Buffer.concat([
    PNG_SIG,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]));
}

function jpegSize(buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error('JPEG-afmetingen ontbreken.');
}

function webpSize(buffer) {
  const type = buffer.subarray(12, 16).toString('ascii');
  if (type === 'VP8X') {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    };
  }
  if (type === 'VP8 ') {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  }
  if (type === 'VP8L') {
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error('WebP-afmetingen ontbreken.');
}

export function probeImageNode(path) {
  const buffer = readFileSync(path);
  let size;
  if (buffer.subarray(0, 8).equals(PNG_SIG)) {
    size = { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  } else if (buffer[0] === 0xff && buffer[1] === 0xd8) size = jpegSize(buffer);
  else if (buffer.subarray(0, 4).toString('ascii') === 'RIFF') size = webpSize(buffer);
  else throw new Error('Alleen JPEG, PNG en WebP zijn toegestaan.');
  return {
    ...size,
    orientation: size.width > size.height ? 'landscape' : size.height > size.width ? 'portrait' : 'square',
  };
}

export function probeImage(path) {
  return probeImageNode(path);
}

export function renderGraphicImage(payload) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('./render-graphic-cli.mjs', import.meta.url))], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 4 * 1024 * 1024,
  });
  let gate = null;
  try {
    gate = JSON.parse(result.stdout || 'null');
  } catch {
    gate = null;
  }
  if (!gate) throw new Error(result.stderr || 'Rendering mislukt.');
  if (!gate.ok && payload.requireQuality !== false) {
    const error = new Error(gate.errors?.join(' ') || 'Visuele kwaliteitscontrole mislukt.');
    error.gate = gate;
    throw error;
  }
  return gate;
}

export function renderImage(payload) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('./render-cli.mjs', import.meta.url))], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 4 * 1024 * 1024,
  });
  let gate = null;
  try {
    gate = JSON.parse(result.stdout || 'null');
  } catch {
    gate = null;
  }
  if (!gate) {
    throw new Error(result.stderr || 'Rendering mislukt.');
  }
  if (!gate.ok && payload.requireQuality !== false) {
    const error = new Error(gate.errors?.join(' ') || 'Visuele kwaliteitscontrole mislukt.');
    error.gate = gate;
    throw error;
  }
  return gate;
}
