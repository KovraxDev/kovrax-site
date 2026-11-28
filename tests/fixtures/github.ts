// A fake GitHub for tests: a fetch that answers from in-memory fixtures. Nothing here touches the network.
// Commit messages and file names carry a marker so tests can prove they never reach stats.json.
import { gzipSync } from 'node:zlib';
import { makeTar } from './tar.ts';

export const LEAK = 'LEAKMARKER';
const API = 'https://api.github.com';

interface FakeRepo {
  name: string;
  private: boolean;
  stars?: number;
  portfolio?: boolean;
  commits: { sha: string; at: string; parents?: number; files: { filename: string; additions: number; deletions: number }[] }[];
  releases?: { tag_name: string; draft: boolean; published_at: string }[];
  tree: { path: string; body: string }[];
}

export const fakeRepos: FakeRepo[] = [
  {
    name: 'ModUpdater',
    private: false,
    stars: 3,
    commits: [
      { sha: 'm1', at: '2026-11-27T19:21:52Z', files: [{ filename: 'core/A.kt', additions: 100, deletions: 0 }, { filename: 'gradlew', additions: 250, deletions: 0 }] },
      { sha: 'm2', at: '2026-11-28T10:00:00Z', files: [{ filename: 'core/A.kt', additions: 20, deletions: 5 }] },
      { sha: 'm3', at: '2026-11-28T15:52:55Z', files: [{ filename: 'core/src/test/kotlin/ATest.kt', additions: 30, deletions: 0 }] },
    ],
    releases: [
      { tag_name: 'v0.1.0', draft: false, published_at: '2026-11-27T22:00:00Z' },
      { tag_name: 'v0.2.0', draft: false, published_at: '2026-11-28T12:00:00Z' },
      { tag_name: 'v0.3.0-draft', draft: true, published_at: '2026-11-28T13:00:00Z' },
    ],
    tree: [
      { path: 'core/A.kt', body: 'package a\n\nclass A\n' },
      { path: 'core/src/test/kotlin/ATest.kt', body: '@Test fun a() {}\n@Test fun b() {}\n' },
      { path: 'gradlew', body: '#!/bin/sh\n'.repeat(250) },
    ],
  },
  {
    name: 'stride',
    private: true,
    commits: [
      { sha: 's1', at: '2026-11-15T13:08:04Z', files: [{ filename: `src/${LEAK}_secret.py`, additions: 40, deletions: 2 }] },
      { sha: 's2', at: '2026-11-15T16:44:05Z', files: [{ filename: 'web/openapi.json', additions: 7000, deletions: 0 }] },
      { sha: 's3', at: '2026-11-16T09:00:00Z', parents: 2, files: [{ filename: 'src/x.py', additions: 999, deletions: 999 }] },
    ],
    releases: [{ tag_name: `v1.0.0-${LEAK}`, draft: false, published_at: '2026-11-15T20:00:00Z' }],
    tree: [
      { path: `src/${LEAK}_secret.py`, body: `# ${LEAK} code\ndef f():\n    return 1\n` },
      { path: 'tests/test_f.py', body: 'def test_f():\n    assert True\n' },
      { path: 'web/openapi.json', body: '{}\n'.repeat(7000) },
    ],
  },
  // a repo with PORTFOLIO.md that is not in the known list → becomes a project
  {
    name: 'newthing',
    private: false,
    portfolio: true,
    commits: [{ sha: 'n1', at: '2026-11-20T12:00:00Z', files: [{ filename: 'main.ts', additions: 5, deletions: 0 }] }],
    tree: [{ path: 'main.ts', body: 'export {}\n' }],
  },
  // neither known nor with PORTFOLIO.md → ignored
  { name: 'scratch', private: false, commits: [], tree: [] },
  // the site itself → skipped
  { name: 'kovrax-site', private: false, commits: [], tree: [] },
];

export interface FakeOptions {
  /** respond 403 + x-ratelimit-remaining: 0 to every call after this many */
  rateLimitAfter?: number;
  graphqlFails?: boolean;
  repos?: FakeRepo[];
}

export function fakeFetch(opts: FakeOptions = {}) {
  const repos = opts.repos ?? fakeRepos;
  const calls: string[] = [];
  const json = (body: unknown, init: ResponseInit = {}) =>
    new Response(JSON.stringify(body), { status: 200, ...init, headers: { 'content-type': 'application/json', ...(init.headers as object) } });
  const f = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push(url);
    const auth = new Headers(init?.headers).get('authorization');
    if (auth !== 'Bearer test-token') return json({ message: 'Bad credentials' }, { status: 401 });
    if (opts.rateLimitAfter != null && calls.length > opts.rateLimitAfter)
      return json({ message: 'API rate limit exceeded' }, { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
    const u = new URL(url);
    const p = u.pathname;
    const page = Number(u.searchParams.get('page') ?? '1');

    if (p === '/user/repos') {
      // two pages, to exercise Link pagination
      const all = repos.map((r) => ({ name: r.name, private: r.private, archived: false, fork: false, default_branch: 'main', stargazers_count: r.stars ?? 0, owner: { login: 'KovraxDev' } }));
      const half = Math.ceil(all.length / 2);
      return page === 1
        ? json(all.slice(0, half), { headers: { link: `<${API}/user/repos?affiliation=owner&per_page=100&page=2>; rel="next"` } })
        : json(all.slice(half));
    }
    if (p === '/graphql') {
      if (opts.graphqlFails) return json({ errors: [{ message: 'Resource not accessible' }] });
      return json({ data: { user: { followers: { totalCount: 12 }, contributionsCollection: { contributionCalendar: {
        totalContributions: 9, weeks: [{ contributionDays: [{ date: '2026-11-27', contributionCount: 4 }, { date: '2026-11-28', contributionCount: 5 }] }] } } } } });
    }
    if (p === '/users/KovraxDev') return json({ followers: 12 });

    const m = p.match(/^\/repos\/KovraxDev\/([^/]+)\/(.+)$/);
    const repo = m && repos.find((r) => r.name === m[1]);
    if (!m || !repo) return json({ message: 'Not Found' }, { status: 404 });
    const rest = m[2]!;
    if (rest === 'contents/PORTFOLIO.md') return repo.portfolio ? json({ name: 'PORTFOLIO.md' }) : json({ message: 'Not Found' }, { status: 404 });
    if (rest === 'commits')
      return json(repo.commits.map((c) => ({ sha: c.sha, commit: { message: `${LEAK} message`, author: { date: c.at }, committer: { date: c.at } }, parents: Array.from({ length: c.parents ?? 1 }, (_, i) => ({ sha: `p${i}` })) })));
    const detail = rest.match(/^commits\/(\w+)$/);
    if (detail) {
      const c = repo.commits.find((x) => x.sha === detail[1]);
      return c ? json({ sha: c.sha, commit: { message: `${LEAK} message` }, files: c.files }) : json({}, { status: 404 });
    }
    if (rest === 'releases') return json(repo.releases ?? []);
    if (rest === 'languages') return json({ Kotlin: 1234 });
    if (rest.startsWith('tarball/')) {
      const tar = makeTar(repo.tree.map((t) => ({ path: `KovraxDev-${repo.name}-abc/${t.path}`, body: t.body })));
      return new Response(gzipSync(tar), { status: 200 });
    }
    return json({ message: 'Not Found' }, { status: 404 });
  };
  return { fetch: f as typeof fetch, calls };
}
