import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { findSecrets } from '../../scripts/lib/secrets.ts';

describe('token scan', () => {
  it('finds github_pat_, classic tokens and the literal token value, in nested files', () => {
    const d = mkdtempSync(join(tmpdir(), 'kovrax-dist-'));
    try {
      mkdirSync(join(d, '_astro'));
      writeFileSync(join(d, 'index.html'), '<p>fine</p>');
      writeFileSync(join(d, '_astro', 'a.js'), 'const t="github_pat_11ABCDEFG0123456789_abcdefghijklmnop"');
      writeFileSync(join(d, 'b.json'), '{"x":"ghp_' + 'a'.repeat(36) + '"}');
      writeFileSync(join(d, 'c.txt'), 'uses secret-value-12345 here');
      const hits = findSecrets(d, ['secret-value-12345']);
      assert.deepEqual(hits.map((h) => h.file.replace(/\\/g, '/')).sort(), ['_astro/a.js', 'b.json', 'c.txt']);
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  });

  it('the built site has no token-like strings (skipped until dist/ exists)', (t) => {
    const dist = new URL('../../dist', import.meta.url);
    if (!existsSync(dist)) return t.skip('no dist/ yet');
    assert.deepEqual(findSecrets(fileURLToPath(dist), [process.env.GITHUB_TOKEN ?? '']), []);
  });
});
