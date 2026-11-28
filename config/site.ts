// Site-wide settings. The build-time data script (scripts/build-data.ts) reads these; nothing here is secret.

export const site = {
  name: 'kovrax',
  tagline: 'D1 Larper', // TODO: plain one-line bio from the owner
  github: 'KovraxDev',
  links: [] as { label: string; href: string }[], // added at the end (owner's request)
};

/** Stars and followers stay hidden until they reach these (owner's answer: 1000). */
export const thresholds = { stars: 1000, followers: 1000 } as const;

/** What the site may show per repo. Private repos: totals only (owner's answer, 28 Nov 2026). */
export type SharePolicy = 'totals' | 'messages' | 'excerpts';
export const sharePolicy = { publicRepos: 'excerpts', privateRepos: 'totals' } satisfies Record<string, SharePolicy>;

/** Files that never count as "lines written": vendored, generated, lockfiles, goldens, binaries. */
export const excludeGlobs = [
  '.claude/skills/**',
  '**/node_modules/**',
  '**/*.lock',
  '**/*lock.json',
  '**/gradlew',
  '**/gradlew.bat',
  '**/gradle/wrapper/**',
  '**/openapi.json',
  'tests/apps/snapshots/**',
  '**/*.{png,jpg,jpeg,gif,webp,avif,ico,svg,ttf,otf,woff,woff2,jar,fit,gz,zip,mcpb}',
];

/**
 * The four known projects. Any other KovraxDev repo becomes a project when it has PORTFOLIO.md at its root.
 * `visibility` here is only the seed's assumption; the live script uses what GitHub reports.
 */
export interface KnownRepo { repo: string; slug: string; title: string; visibility: 'public' | 'private' }
export const knownRepos: KnownRepo[] = [
  { repo: 'stride', slug: 'stride', title: 'Stride', visibility: 'private' },
  { repo: 'ModUpdater', slug: 'modupdater', title: 'Skyblock Mod Updater', visibility: 'public' },
  { repo: 'java-injection-poc', slug: 'switchboard', title: 'Switchboard', visibility: 'public' },
  { repo: 'kovtils', slug: 'kovtils', title: 'Kovtils', visibility: 'private' },
];

/** Repos that are never projects (the site itself). */
export const skipRepos = ['kovrax-site'];

/**
 * Speed stories on the page: only clusters of at least this many commits. Smaller ones aren't a story, and
 * Switchboard's 7 commits in under an hour came after work done before its first commit (plan §0 #7).
 */
export const speedStories = { minCommits: 10 } as const;
