// npm "postbuild": fail the build if dist/ contains anything that looks like a GitHub token (or the token itself).
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSecrets } from './lib/secrets.ts';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (!existsSync(dist)) {
  console.error('[check-dist] dist/ not found; run the build first');
  process.exit(1);
}
const hits = findSecrets(dist, [process.env.GITHUB_TOKEN?.trim() ?? '']);
if (hits.length) {
  for (const h of hits) console.error(`[check-dist] ${h.file}: matches ${h.what}`);
  console.error('[check-dist] FAILED: a token-like string is in the built site');
  process.exit(1);
}
console.log('[check-dist] ok: no token-like strings in dist/');
