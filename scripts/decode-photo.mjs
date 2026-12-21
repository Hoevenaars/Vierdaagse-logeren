#!/usr/bin/env node
/** Decode JPEG or WebP to PNG for the social renderer. */

import { readFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import sharp from 'sharp';
import { writePng } from '../packages/social-engine/src/image.mjs';

const [input, output] = process.argv.slice(2);
const buffer = readFileSync(input);

if (buffer[0] === 0xff && buffer[1] === 0xd8) {
  const decoded = jpeg.decode(buffer, { useTArray: true });
  const rgba = Buffer.alloc(decoded.width * decoded.height * 4);
  for (let i = 0, j = 0; i < decoded.data.length; i += 4, j += 4) {
    rgba[j] = decoded.data[i];
    rgba[j + 1] = decoded.data[i + 1];
    rgba[j + 2] = decoded.data[i + 2];
    rgba[j + 3] = decoded.data[i + 3] ?? 255;
  }
  writePng(output, decoded.width, decoded.height, rgba);
} else {
  const decoded = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  writePng(output, decoded.info.width, decoded.info.height, decoded.data);
}
