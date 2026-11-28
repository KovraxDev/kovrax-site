// Scan built output for anything that looks like a GitHub token. Used by scripts/check-dist.ts after every build.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const TOKEN_PATTERNS: RegExp[] = [/github_pat_/, /\bgh[pousr]_[A-Za-z0-9]{30,}/];

export function findSecrets(dir: string, extraNeedles: string[] = []): { file: string; what: string }[] {
  const hits: { file: string; what: string }[] = [];
  const needles = extraNeedles.filter((n) => n && n.length >= 8);
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) {
        walk(p);
        continue;
      }
      const text = readFileSync(p).toString('latin1');
      for (const re of TOKEN_PATTERNS) if (re.test(text)) hits.push({ file: relative(dir, p), what: re.source });
      for (const n of needles) if (text.includes(n)) hits.push({ file: relative(dir, p), what: 'the GITHUB_TOKEN value' });
    }
  };
  walk(dir);
  return hits;
}
