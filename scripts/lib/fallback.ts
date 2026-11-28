// What to use when the live pull fails: the last good stats.json from the deployed site, then the committed seed.
// Nothing here throws; the build must never fail because of GitHub.
import { isStats, type Stats } from '../../src/lib/stats-schema.ts';

/** The deployed site's previous stats. Keeps its own generatedAt; a copy of a seed stays labelled "seed". */
export async function lastGood(siteUrl: string | undefined, f: typeof fetch = globalThis.fetch, timeoutMs = 15_000): Promise<Stats | null> {
  if (!siteUrl) return null;
  try {
    const res = await f(new URL('/data/stats.json', siteUrl), { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const s: unknown = await res.json();
    if (!isStats(s)) return null;
    return { ...s, source: s.source === 'seed' ? 'seed' : 'last-good' };
  } catch {
    return null;
  }
}

export function fromSeed(seedText: string): Stats {
  const s: unknown = JSON.parse(seedText);
  if (!isStats(s)) throw new Error('data/seed/stats.json does not match the stats schema');
  return { ...s, source: 'seed' };
}

export interface Resolve {
  live: () => Promise<Stats>;
  lastGood: () => Promise<Stats | null>;
  seed: () => Stats;
  log?: (msg: string) => void;
}

/** live → last good → seed. Returns the first that works. */
export async function resolveStats(r: Resolve): Promise<Stats> {
  const log = r.log ?? (() => {});
  try {
    return await r.live();
  } catch (e) {
    log(`live GitHub data failed: ${(e as Error).message}`);
  }
  const lg = await r.lastGood();
  if (lg) {
    log(`using last good data from the live site (generated ${lg.generatedAt})`);
    return lg;
  }
  log('using the committed seed data');
  return r.seed();
}
