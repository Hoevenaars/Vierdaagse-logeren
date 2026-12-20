import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'src/lib/brand-assets.mjs');
const dest = join(root, 'public/brand/brand-assets.mjs');

mkdirSync(dirname(dest), { recursive: true });
copyFileSync(source, dest);
