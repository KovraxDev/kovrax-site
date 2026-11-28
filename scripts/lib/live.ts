// Collect everything from GitHub for one owner. Network goes only through the injected client, so tests use fixtures.
// Commit messages arrive in the API responses but are never copied into a record (CommitRec has no field for them).
import { gunzipSync } from 'node:zlib';
import type { KnownRepo } from '../../config/site.ts';
import type { RawProject, RawRelease } from './assemble.ts';
import { countFiles } from './count.ts';
import type { GitHub } from './github.ts';
import { pool } from './github.ts';
import type { CommitRec } from './history.ts';
import { readTar, stripRoot } from './tar.ts';

interface ApiRepo {
  name: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  default_branch: string;
  stargazers_count: number;
  owner: { login: string };
}
interface ApiCommit {
  sha: string;
  commit: { author: { date: string } | null; committer: { date: string } | null };
  parents: { sha: string }[];
}
interface ApiCommitDetail {
  files?: { filename: string; additions: number; deletions: number }[];
}
interface ApiRelease {
  tag_name: string;
  draft: boolean;
  published_at: string | null;
}

/** Per-commit line counts after exclusions, keyed by SHA. Commits never change, so this is safe to keep between builds. */
export type LineCache = Record<string, { a: number; d: number }>;

export interface LiveOptions {
  owner: string;
  known: KnownRepo[];
  skip: string[];
  exclude: (path: string) => boolean;
  cache: LineCache;
  concurrency?: number;
  log?: (msg: string) => void;
}

export interface LiveResult {
  projects: RawProject[];
  calendar: { total: number; days: { date: string; count: number }[] } | null;
  social: { stars: number; followers: number };
}

const CAL_QUERY = `query($login: String!) { user(login: $login) { followers { totalCount }
  contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }`;

export async function collectLive(gh: GitHub, o: LiveOptions): Promise<LiveResult> {
  const log = o.log ?? (() => {});
  const n = o.concurrency ?? 6;
  const lc = (s: string) => s.toLowerCase();

  // ---- discover: the owner's repos (the token sees private ones), projects = PORTFOLIO.md or known ----
  const repos = (await gh.all<ApiRepo>('/user/repos?affiliation=owner&per_page=100')).filter(
    (r) => lc(r.owner.login) === lc(o.owner) && !r.fork && !o.skip.map(lc).includes(lc(r.name)),
  );
  for (const k of o.known) {
    if (!repos.some((r) => lc(r.name) === lc(k.repo))) throw new Error(`known repo ${k.repo} not visible to the token (give the token read access to it; refusing to publish totals without it)`);
  }
  const withPortfolio = await pool(repos, n, async (r) => ({
    r,
    portfolio: await gh.exists(`/repos/${o.owner}/${r.name}/contents/PORTFOLIO.md`),
  }));
  const chosen = withPortfolio.filter(({ r, portfolio }) => portfolio || o.known.some((k) => lc(k.repo) === lc(r.name)));
  log(`projects: ${chosen.map(({ r }) => r.name).join(', ')}`);

  const projects: RawProject[] = [];
  for (const { r, portfolio } of chosen) {
    const known = o.known.find((k) => lc(k.repo) === lc(r.name));
    const path = `/repos/${o.owner}/${r.name}`;
    const [list, releases, languages, tarball] = await Promise.all([
      gh.all<ApiCommit>(`${path}/commits?sha=${encodeURIComponent(r.default_branch)}&per_page=100`),
      gh.all<ApiRelease>(`${path}/releases?per_page=100`),
      gh.json<Record<string, number>>(`${path}/languages`),
      gh.bytes(`${path}/tarball/${encodeURIComponent(r.default_branch)}`),
    ]);

    const misses = list.filter((c) => c.parents.length < 2 && !o.cache[c.sha]);
    await pool(misses, n, async (c) => {
      const pages = await gh.pages<ApiCommitDetail>(`${path}/commits/${c.sha}?per_page=100`);
      let a = 0;
      let d = 0;
      for (const f of pages.flatMap((p) => p.files ?? [])) {
        if (o.exclude(f.filename)) continue;
        a += f.additions;
        d += f.deletions;
      }
      o.cache[c.sha] = { a, d };
    });
    log(`${r.name}: ${list.length} commits (${misses.length} fetched, ${list.length - misses.length} cached or merges)`);

    const commits: CommitRec[] = list.map((c) => {
      const merge = c.parents.length > 1;
      const line = merge ? null : o.cache[c.sha]!;
      return {
        project: known?.slug ?? lc(r.name),
        at: c.commit.author?.date ?? c.commit.committer?.date ?? '',
        merge,
        additions: line ? line.a : null,
        deletions: line ? line.d : null,
      };
    });

    const raw = tarball[0] === 0x1f && tarball[1] === 0x8b ? gunzipSync(tarball) : tarball;
    const files = [...readTar(raw)].map((e) => ({ path: stripRoot(e.path), data: e.data }));

    projects.push({
      slug: known?.slug ?? lc(r.name),
      repo: r.name,
      title: known?.title ?? r.name,
      visibility: r.private ? 'private' : 'public',
      hasPortfolio: portfolio,
      commits,
      releases: releases.map((x): RawRelease => ({ tag: x.tag_name, draft: x.draft, publishedAt: x.published_at })),
      githubLanguages: languages,
      code: countFiles(files, o.exclude),
    });
  }

  // ---- contribution calendar and followers (GraphQL); the calendar is optional, commits can stand in ----
  let calendar: LiveResult['calendar'] = null;
  let followers = 0;
  try {
    type Cal = { user: { followers: { totalCount: number }; contributionsCollection: { contributionCalendar: {
      totalContributions: number; weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } } } };
    const data = await gh.graphql<Cal>(CAL_QUERY, { login: o.owner });
    const cal = data.user.contributionsCollection.contributionCalendar;
    calendar = {
      total: cal.totalContributions,
      days: cal.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
    };
    followers = data.user.followers.totalCount;
  } catch (e) {
    log(`contribution calendar unavailable (${(e as Error).message}); deriving it from commits`);
    followers = (await gh.json<{ followers: number }>(`/users/${o.owner}`)).followers;
  }

  return { projects, calendar, social: { stars: repos.filter((r) => !r.private).reduce((a, r) => a + r.stargazers_count, 0), followers } };
}
