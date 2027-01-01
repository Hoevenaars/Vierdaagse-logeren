import { readFileSync } from 'node:fs';

function readCmap(fontPath) {
  const buffer = readFileSync(fontPath);
  const tables = buffer.readUInt16BE(4);
  let cmapOffset = 0;
  for (let i = 0; i < tables; i += 1) {
    const entry = 12 + i * 16;
    if (buffer.subarray(entry, entry + 4).toString('ascii') === 'cmap') cmapOffset = buffer.readUInt32BE(entry + 8);
  }
  if (!cmapOffset) throw new Error('Font mist een cmap.');
  const count = buffer.readUInt16BE(cmapOffset + 2);
  let format4 = 0;
  for (let i = 0; i < count; i += 1) {
    const record = cmapOffset + 4 + i * 8;
    const platform = buffer.readUInt16BE(record);
    const encoding = buffer.readUInt16BE(record + 2);
    const offset = cmapOffset + buffer.readUInt32BE(record + 4);
    if ((platform === 3 && (encoding === 1 || encoding === 10)) || (platform === 0 && encoding <= 4)) {
      if (buffer.readUInt16BE(offset) === 4) format4 = offset;
    }
  }
  if (!format4) throw new Error('Font mist Unicode-glyphs.');
  const segCount = buffer.readUInt16BE(format4 + 6) / 2;
  const endCodes = format4 + 14;
  const startCodes = endCodes + segCount * 2 + 2;
  const idDelta = startCodes + segCount * 2;
  const idRangeOffset = idDelta + segCount * 2;
  return (code) => {
    for (let i = 0; i < segCount; i += 1) {
      const end = buffer.readUInt16BE(endCodes + i * 2);
      const start = buffer.readUInt16BE(startCodes + i * 2);
      if (code < start || code > end) continue;
      const delta = buffer.readInt16BE(idDelta + i * 2);
      const range = buffer.readUInt16BE(idRangeOffset + i * 2);
      if (range === 0) return ((code + delta) & 0xffff) !== 0;
      const glyphOffset = idRangeOffset + i * 2 + range + (code - start) * 2;
      const glyph = buffer.readUInt16BE(glyphOffset);
      return glyph !== 0 && ((glyph + delta) & 0xffff) !== 0;
    }
    return false;
  };
}

const glyphCache = new Map();

export function missingGlyphs(text, fontPath) {
  if (!glyphCache.has(fontPath)) glyphCache.set(fontPath, readCmap(fontPath));
  const has = glyphCache.get(fontPath);
  const missing = [];
  for (const char of String(text || '')) {
    if (char === '\n' || char === ' ') continue;
    if (!has(char.codePointAt(0))) missing.push(char);
  }
  return [...new Set(missing)];
}

