import { renderSocialVisual } from './visual-engine.mjs';

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
try {
  const gate = await renderSocialVisual(payload);
  process.stdout.write(JSON.stringify(gate));
  if (!gate.ok) process.exitCode = 2;
} catch (error) {
  process.stdout.write(JSON.stringify({
    ok: false,
    errors: [error instanceof Error ? error.message : 'Rendering mislukt.'],
  }));
  process.exitCode = 1;
}
