import { writeFileSync } from 'node:fs';
import { buildConceptPosts } from '../packages/social-engine/src/camping-concepts.mjs';
import { loadImageBank, selectBankImage } from '../packages/social-engine/src/image-bank.mjs';

const images = loadImageBank();
const posts = buildConceptPosts(images, selectBankImage);
const report = {
  imported: images.length,
  unique: new Set(images.map((image) => image.hash)).size,
  socialReady: images.filter((image) => image.usable).length,
  publicationApproved: 0,
  images: images.map((image) => ({
    id: image.id,
    file: image.file,
    category: image.category,
    width: image.width,
    height: image.height,
    bytes: image.bytes,
    usable: image.usable,
    reasons: image.reasons,
    alt: image.alt,
  })),
  concepts: posts,
};
writeFileSync('/tmp/vl-image-bank-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  imported: report.imported,
  socialReady: report.socialReady,
  concepts: posts.length,
  camping: posts.filter((post) => post.camping).length,
  withImage: posts.filter((post) => post.imageId).length,
}, null, 2));
