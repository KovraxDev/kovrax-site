// Build-time data: runs before `astro build` (npm "prebuild"). Writes data/generated/stats.json.
// live GitHub (needs GITHUB_TOKEN) → last good stats from the deployed site (SITE_URL) → data/seed/stats.json.
// Always exits 0: the build never fails because of GitHub. The token is read here only and never written anywhere.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { excludeGlobs, knownRepos, site, skipRepos, thresholds } from '../config/site.ts';
import { assemble } from './lib/assemble.ts';
import { fromSeed, lastGood, resolveStats } from './lib/fallback.ts';
import { makeExcluder } from './lib/glob.ts';
import { makeClient } from './lib/github.ts';
import { collectLive, type LineCache } from './lib/live.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'data', 'generated');
const outFile = join(outDir, 'stats.json');
const cacheFile = join(outDir, 'line-cache.json');
const seedFile = join(root, 'data', 'seed', 'stats.json');

const token = process.env.GITHUB_TOKEN?.trim();
const redact = (s: string) => (token ? s.split(token).join('[token]') : s);
const log = (m: string) => console.log(`[data] ${redact(m)}`);

function readCache(key: string): LineCache {
  try {
    const c = JSON.parse(readFileSync(cacheFile, 'utf8')) as { key: string; lines: LineCache };
    return c.key === key ? c.lines : {};
  } catch {
    return {};
  }
}

async function main(): Promise<void> {
  const exclude = makeExcluder(excludeGlobs);
  const cacheKey = JSON.stringify(excludeGlobs);
  const cache = readCache(cacheKey);

  const stats = await resolveStats({
    log,
    live: async () => {
      if (!token) throw new Error('no GITHUB_TOKEN set');
      const gh = makeClient({ token });
      const r = await collectLive(gh, { owner: site.github, known: knownRepos, skip: skipRepos, exclude, cache, log });
      mkdirSync(outDir, { recursive: true });
      writeFileSync(cacheFile, JSON.stringify({ key: cacheKey, lines: cache }));
      return assemble({
        projects: r.projects,
        generatedAt: new Date().toISOString(),
        source: 'live',
        sourceNote: 'Pulled from the GitHub API at build time.',
        calendar: r.calendar,
        social: r.social,
        thresholds,
        exclusions: excludeGlobs,
      });
    },
    lastGood: () => lastGood(process.env.SITE_URL),
    seed: () => fromSeed(readFileSync(seedFile, 'utf8')),
  });

  mkdirSync(outDir, { recursive: true });
  writeFileSync(outFile, JSON.stringify(stats, null, 1) + '\n');
  const t = stats.totals;
  log(`wrote ${outFile.slice(root.length + 1)}: source=${stats.source}, ${t.projects} projects, ${t.commits} commits, ${stats.window.days} days`);
}

main().catch((e) => {
  // Last resort: even an unexpected bug here must not break the build if a seed can be copied.
  log(`unexpected error: ${(e as Error).message}`);
  try {
    if (!existsSync(outFile)) {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(outFile, JSON.stringify(fromSeed(readFileSync(seedFile, 'utf8')), null, 1) + '\n');
      log('wrote the seed as a last resort');
    }
  } catch (e2) {
    log(`could not write the seed either: ${(e2 as Error).message}`);
  }
});
