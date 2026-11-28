// Site-wide settings. The build-time data script (M2) reads these; nothing here is secret.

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

/** Fallback window for the headline pitch until the live data script exists. */
export const pitchWindow = { from: '2026-11-08', to: '2026-11-28' } as const;
