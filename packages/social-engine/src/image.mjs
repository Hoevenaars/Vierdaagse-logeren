/** Deterministic image probe and renderer. Uses Pillow when present, otherwise Node. */

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';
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

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function readPng(buffer) {
  if (!buffer.subarray(0, 8).equals(PNG_SIG)) throw new Error('Geen PNG.');
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || (data[9] !== 2 && data[9] !== 6)) throw new Error('PNG-formaat wordt niet ondersteund.');
      colorType = data[9];
    }
    if (type === 'IDAT') idat.push(data);
    if (type === 'IEND') break;
    offset += 12 + length;
  }
  const inflated = inflateSync(Buffer.concat(idat));
  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const rgba = Buffer.alloc(width * height * 4);
  let src = 0;
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const filter = inflated[src];
    src += 1;
    const row = Buffer.from(inflated.subarray(src, src + stride));
    src += stride;
    for (let i = 0; i < stride; i += 1) {
      const left = i >= bpp ? row[i - bpp] : 0;
      const up = prev[i];
      const upLeft = i >= bpp ? prev[i - bpp] : 0;
      if (filter === 1) row[i] = (row[i] + left) & 255;
      else if (filter === 2) row[i] = (row[i] + up) & 255;
      else if (filter === 3) row[i] = (row[i] + Math.floor((left + up) / 2)) & 255;
      else if (filter === 4) row[i] = (row[i] + paeth(left, up, upLeft)) & 255;
    }
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      rgba[i] = row[x * bpp];
      rgba[i + 1] = row[x * bpp + 1];
      rgba[i + 2] = row[x * bpp + 2];
      rgba[i + 3] = bpp === 4 ? row[x * bpp + 3] : 255;
    }
    prev = row;
  }
  return { width, height, rgba };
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

const GLYPHS = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  b: ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
  c: ['00000', '00000', '01110', '10000', '10000', '10001', '01110'],
  d: ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  f: ['00110', '01000', '11100', '01000', '01000', '01000', '01000'],
  g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
  h: ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  j: ['00010', '00000', '00110', '00010', '00010', '10010', '01100'],
  k: ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  n: ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  p: ['00000', '11110', '10001', '10001', '11110', '10000', '10000'],
  q: ['00000', '01111', '10001', '10001', '01111', '00001', '00001'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  t: ['01000', '01000', '11100', '01000', '01000', '01001', '00110'],
  u: ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  w: ['00000', '00000', '10001', '10001', '10101', '10101', '01010'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  y: ['00000', '10001', '10001', '01111', '00001', '00001', '01110'],
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
};

function drawText(rgba, width, height, text, x, y, scale, color) {
  let cursor = x;
  for (const raw of text) {
    const char = GLYPHS[raw] ? raw : foldChar(raw);
    const glyph = GLYPHS[char] || GLYPHS[char.toUpperCase()] || GLYPHS[' '];
    for (let gy = 0; gy < 7; gy += 1) {
      for (let gx = 0; gx < 5; gx += 1) {
        if (glyph[gy][gx] !== '1') continue;
        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            const px = cursor + gx * scale + sx;
            const py = y + gy * scale + sy;
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const i = (py * width + px) * 4;
            rgba[i] = color[0];
            rgba[i + 1] = color[1];
            rgba[i + 2] = color[2];
            rgba[i + 3] = 255;
          }
        }
      }
    }
    cursor += 6 * scale;
  }
}

function coverCrop(image, width, height) {
  const srcRatio = image.width / image.height;
  const dstRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;
  if (srcRatio > dstRatio) {
    sw = Math.round(image.height * dstRatio);
    sx = Math.floor((image.width - sw) / 2);
  } else {
    sh = Math.round(image.width / dstRatio);
    sy = Math.floor((image.height - sh) / 2);
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const srcX = Math.min(image.width - 1, sx + Math.floor((x * sw) / width));
      const srcY = Math.min(image.height - 1, sy + Math.floor((y * sh) / height));
      image.rgba.copy(rgba, (y * width + x) * 4, (srcY * image.width + srcX) * 4, (srcY * image.width + srcX) * 4 + 4);
    }
  }
  return { width, height, rgba };
}

function blit(dst, src, dx, dy, dw, dh) {
  for (let y = 0; y < dh; y += 1) {
    for (let x = 0; x < dw; x += 1) {
      const sx = Math.min(src.width - 1, Math.floor((x * src.width) / dw));
      const sy = Math.min(src.height - 1, Math.floor((y * src.height) / dh));
      const si = (sy * src.width + sx) * 4;
      const di = ((dy + y) * dst.width + (dx + x)) * 4;
      const alpha = src.rgba[si + 3] / 255;
      dst.rgba[di] = Math.round(src.rgba[si] * alpha + dst.rgba[di] * (1 - alpha));
      dst.rgba[di + 1] = Math.round(src.rgba[si + 1] * alpha + dst.rgba[di + 1] * (1 - alpha));
      dst.rgba[di + 2] = Math.round(src.rgba[si + 2] * alpha + dst.rgba[di + 2] * (1 - alpha));
      dst.rgba[di + 3] = 255;
    }
  }
}

export function renderImageNode(payload) {
  const photoBuf = readFileSync(payload.photo);
  if (!photoBuf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('Node-renderer verwacht een PNG-foto als Pillow ontbreekt.');
  }
  const canvas = coverCrop(readPng(photoBuf), payload.width, payload.height);
  const bandTop = Math.floor(payload.height * 0.62);
  for (let y = bandTop; y < payload.height; y += 1) {
    for (let x = 0; x < payload.width; x += 1) {
      const i = (y * payload.width + x) * 4;
      canvas.rgba[i] = Math.round(canvas.rgba[i] * 0.18 + 4 * 0.82);
      canvas.rgba[i + 1] = Math.round(canvas.rgba[i + 1] * 0.18 + 52 * 0.82);
      canvas.rgba[i + 2] = Math.round(canvas.rgba[i + 2] * 0.18 + 44 * 0.82);
    }
  }
  const scale = Math.max(3, Math.floor(payload.width / 220));
  const words = String(payload.headline || '').split(/\s+/);
  const lines = [];
  let current = '';
  const maxChars = Math.floor((payload.width - 80) / (6 * scale));
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (trial.length <= maxChars) current = trial;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, 4).forEach((line, index) => {
    drawText(canvas.rgba, canvas.width, canvas.height, line, 40, bandTop + 28 + index * (8 * scale), scale, [245, 239, 225]);
  });
  drawText(canvas.rgba, canvas.width, canvas.height, String(payload.cta || ''), 40, payload.height - 70, Math.max(2, scale - 1), [239, 159, 39]);
  const logo = readPng(readFileSync(payload.logo));
  const logoW = Math.max(140, Math.floor(payload.width / 6));
  const logoH = Math.round(logo.height * (logoW / logo.width));
  blit(canvas, logo, 40, 32, logoW, logoH);
  writePng(payload.out, canvas.width, canvas.height, canvas.rgba);
}

function foldChar(char) {
  if (char === 'ß') return 'ss';
  const folded = char.normalize('NFD').replace(/\p{M}/gu, '');
  return folded || ' ';
}

export function decodePhotoToPng(path) {
  const buffer = readFileSync(path);
  if (buffer.subarray(0, 8).equals(PNG_SIG)) return path;
  const out = `${path}.decoded.png`;
  const decoded = spawnSync(process.execPath, [fileURLToPath(new URL('../../../scripts/decode-photo.mjs', import.meta.url)), path, out], {
    encoding: 'utf8',
  });
  if (decoded.status === 0) return out;
  const converted = spawnSync('ffmpeg', ['-y', '-i', path, out], { encoding: 'utf8' });
  if (converted.status === 0) return out;
  const pillow = spawnSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGBA").save(sys.argv[2])', path, out], { encoding: 'utf8' });
  if (pillow.status === 0) return out;
  throw new Error('Foto kon niet worden gelezen. JPEG, PNG en WebP moeten decodeerbaar zijn.');
}

export function probeImage(path) {
  return probeImageNode(path);
}

export function renderImage(payload) {
  const photo = decodePhotoToPng(payload.photo);
  renderImageNode({ ...payload, photo });
}
