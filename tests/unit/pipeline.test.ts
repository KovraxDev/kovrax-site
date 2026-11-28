// The whole live pipeline against a fake GitHub (fixtures), plus privacy, thresholds and fallbacks.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { excludeGlobs, type KnownRepo } from '../../config/site.ts';
import { assemble, gate } from '../../scripts/lib/assemble.ts';
import { fromSeed, lastGood, resolveStats } from '../../scripts/lib/fallback.ts';
import { makeExcluder } from '../../scripts/lib/glob.ts';
import { GitHubError, makeClient } from '../../scripts/lib/github.ts';
import { collectLive, type LineCache } from '../../scripts/lib/live.ts';
import { isStats, type Stats } from '../../src/lib/stats-schema.ts';
import { fakeFetch, LEAK } from '../fixtures/github.ts';

const known: KnownRepo[] = [
  { repo: 'stride', slug: 'stride', title: 'Stride', visibility: 'private' },
  { repo: 'ModUpdater', slug: 'modupdater', title: 'Skyblock Mod Updater', visibility: 'public' },
];
const exclude = makeExcluder(excludeGlobs);

async function liveStats(opts: Parameters<typeof fakeFetch>[0] = {}, cache: LineCache = {}) {
  const fake = fakeFetch(opts);
  const gh = makeClient({ token: 'test-token', fetch: fake.fetch, retries: 0 });
  const r = await collectLive(gh, { owner: 'KovraxDev', known, skip: ['kovrax-site'], exclude, cache });
  const stats = assemble({
    projects: r.projects,
    generatedAt: '2026-11-28T18:22:00Z',
    source: 'live',
    sourceNote: 'test',
    calendar: r.calendar,
    social: r.social,
    thresholds: { stars: 1000, followers: 1000 },
    exclusions: excludeGlobs,
  });
  return { stats, fake, r };
}

const baseInput = (x: Awaited<ReturnType<typeof liveStats>>) => ({
  projects: x.r.projects,
  generatedAt: '2026-11-28T18:22:00Z',
  source: 'live' as const,
  sourceNote: 'test',
  calendar: x.r.calendar,
  social: x.r.social,
  thresholds: { stars: 1000, followers: 1000 },
  exclusions: excludeGlobs,
});

describe('live pipeline (fake GitHub)', () => {
  it('discovers known repos and PORTFOLIO.md repos, skips the rest', async () => {
    const { stats } = await liveStats();
    assert.deepEqual(stats.projects.map((p) => p.slug).sort(), ['modupdater', 'newthing', 'stride']);
    assert.equal(stats.totals.projects, 3);
    assert.equal(stats.projects.find((p) => p.slug === 'newthing')!.hasPortfolio, true);
    assert.ok(isStats(stats));
  });

  it('counts lines per commit with exclusions, and skips merge diffs', async () => {
    const { stats } = await liveStats();
    const mu = stats.projects.find((p) => p.slug === 'modupdater')!;
    assert.equal(mu.linesAdded, 150); // gradlew's 250 excluded
    assert.equal(mu.linesRemoved, 5);
    const st = stats.projects.find((p) => p.slug === 'stride')!;
    assert.equal(st.linesAdded, 40); // openapi.json excluded, merge's 999 not counted
    assert.equal(st.merges, 1);
    assert.equal(stats.totals.commits, 7);
    assert.equal(stats.totals.merges, 1);
  });

  it('counts the HEAD tarball: lines and declared tests, exclusions applied', async () => {
    const { stats } = await liveStats();
    const mu = stats.projects.find((p) => p.slug === 'modupdater')!;
    assert.equal(mu.code.code, 3);
    assert.equal(mu.code.tests, 2);
    assert.equal(mu.code.testsDeclared, 2);
    assert.equal(mu.code.excludedFiles, 1);
    const st = stats.projects.find((p) => p.slug === 'stride')!;
    assert.equal(st.code.testsDeclared, 1);
    assert.equal(st.code.byLanguage.Python, 5);
    assert.equal(stats.totals.testsDeclared, 3);
    assert.equal(stats.totals.linesToday, 3 + 2 + 3 + 2 + 1);
  });

  it('releases: drafts ignored; the latest tag only for public repos', async () => {
    const { stats } = await liveStats();
    assert.deepEqual(stats.projects.find((p) => p.slug === 'modupdater')!.releases, { count: 2, latest: 'v0.2.0' });
    assert.deepEqual(stats.projects.find((p) => p.slug === 'stride')!.releases, { count: 1, latest: null });
  });

  it('private repos: no commit messages, file names, code, tags or times of day leave the build', async () => {
    const { stats } = await liveStats();
    const text = JSON.stringify(stats);
    assert.ok(!text.includes(LEAK), 'a marked message, file name, code line or tag leaked');
    assert.ok(!/"sha"|"message"|"filename"/.test(text));
    const s = stats.speed.find((x) => x.slug === 'stride')!;
    assert.match(s.from, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(s.commits, 3);
    const m = stats.speed.find((x) => x.slug === 'modupdater')!;
    assert.deepEqual([m.commits, m.hours], [3, 20.5]);
  });

  it('stars and followers stay hidden under the threshold', async () => {
    const { stats, r } = await liveStats();
    assert.deepEqual(r.social, { stars: 3, followers: 12 }); // stars from public repos only
    assert.deepEqual(stats.social, { stars: null, followers: null });
    assert.equal(gate(999, 1000), null);
    assert.equal(gate(1000, 1000), 1000);
    assert.equal(gate(null, 1000), null);
  });

  it('GraphQL calendar only when it covers the window’s commits; commits otherwise', async () => {
    // the fixture calendar has 9 contributions in the window but there are 7 commits: covered → graphql
    const a = await liveStats();
    assert.equal(a.stats.calendar.source, 'graphql');
    assert.equal(a.stats.calendar.total, 9);
    // an under-counting calendar (fewer contributions than commits) is replaced by one built from commits
    const under = assemble({ ...baseInput(a), calendar: { total: 2, days: [{ date: '2026-11-28', count: 2 }] } });
    assert.equal(under.calendar.source, 'commits');
    assert.equal(under.calendar.total, 7);
    const b = await liveStats({ graphqlFails: true });
    assert.equal(b.stats.calendar.source, 'commits');
    assert.equal(b.stats.calendar.total, 7);
  });

  it('reuses the line cache instead of refetching commits', async () => {
    const cache: LineCache = {};
    const first = await liveStats({}, cache);
    const n1 = first.fake.calls.filter((u) => /\/commits\/\w+/.test(u)).length;
    assert.equal(n1, 6); // m1 m2 m3 s1 s2 n1; s3 is a merge and is never fetched
    const second = await liveStats({}, cache);
    assert.equal(second.fake.calls.filter((u) => /\/commits\/\w+/.test(u)).length, 0);
    assert.equal(second.stats.totals.linesAdded, first.stats.totals.linesAdded);
  });

  it('a rate limit throws a GitHubError marked rateLimited', async () => {
    await assert.rejects(liveStats({ rateLimitAfter: 3 }), (e: unknown) => e instanceof GitHubError && e.rateLimited);
  });
});

describe('fallbacks', () => {
  const seedText = async () => JSON.stringify({ ...(await liveStats()).stats, source: 'seed' });

  it('live → last good → seed, never throwing', async () => {
    const good = { ...(await liveStats()).stats, generatedAt: '2026-11-27T04:17:00Z' } as Stats;
    const seed = fromSeed(await seedText());
    const fail = async (): Promise<Stats> => {
      throw new GitHubError('rate limited', 403, true);
    };
    assert.equal((await resolveStats({ live: async () => good, lastGood: async () => null, seed: () => seed })).source, 'live');
    const lg = await resolveStats({ live: fail, lastGood: async () => ({ ...good, source: 'last-good' }), seed: () => seed });
    assert.equal(lg.source, 'last-good');
    assert.equal(lg.generatedAt, '2026-11-27T04:17:00Z');
    assert.equal((await resolveStats({ live: fail, lastGood: async () => null, seed: () => seed })).source, 'seed');
  });

  it('lastGood fetches /data/stats.json from the site, validates it and relabels it', async () => {
    const good = (await liveStats()).stats;
    const ok = (async () => new Response(JSON.stringify(good))) as unknown as typeof fetch;
    const r = await lastGood('https://example.test', ok);
    assert.equal(r?.source, 'last-good');
    assert.equal(r?.generatedAt, good.generatedAt);
    const seedy = (async () => new Response(JSON.stringify({ ...good, source: 'seed' }))) as unknown as typeof fetch;
    assert.equal((await lastGood('https://example.test', seedy))?.source, 'seed');
    const junk = (async () => new Response('{"nope":1}')) as unknown as typeof fetch;
    assert.equal(await lastGood('https://example.test', junk), null);
    const down = (async () => {
      throw new Error('ENOTFOUND');
    }) as unknown as typeof fetch;
    assert.equal(await lastGood('https://example.test', down), null);
    assert.equal(await lastGood(undefined, ok), null);
  });

  it('the committed seed is valid and labelled seed', async () => {
    const { readFileSync } = await import('node:fs');
    const s = fromSeed(readFileSync(new URL('../../data/seed/stats.json', import.meta.url), 'utf8'));
    assert.equal(s.source, 'seed');
    assert.ok(s.totals.commits > 0);
    // privacy holds in the committed file too: private repos carry dates, never times of day or tag names
    const priv = new Set(s.projects.filter((p) => p.visibility === 'private').map((p) => p.slug));
    for (const x of s.speed.filter((x) => priv.has(x.slug))) {
      assert.match(x.from, /^\d{4}-\d{2}-\d{2}$/, x.slug);
      assert.match(x.to, /^\d{4}-\d{2}-\d{2}$/, x.slug);
    }
    for (const p of s.projects.filter((p) => priv.has(p.slug))) assert.equal(p.releases.latest, null);
    assert.deepEqual(s.social, { stars: null, followers: null });
  });
});
