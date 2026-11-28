// The shape of data/generated/stats.json (and data/seed/stats.json). Written by scripts/build-data.ts, read by the page.
// Pure types plus one validator: no Node or browser APIs, so both sides can import it.
// Privacy by construction: nothing here can hold a commit message, a file name, a SHA or code.

export type Source = 'live' | 'last-good' | 'seed';
export type Visibility = 'public' | 'private';

export interface CodeCount {
  /** raw lines (blank lines included) in hand-written source, tests excluded */
  code: number;
  tests: number;
  docs: number;
  other: number;
  /** code + tests lines per language */
  byLanguage: Record<string, number>;
  /** declared test functions, per rule ("def test_", "@Test", "test(/it(") */
  testsDeclared: number;
  testsByRule: Record<string, number>;
  files: number;
  excludedFiles: number;
}

export interface Project {
  slug: string;
  repo: string;
  title: string;
  visibility: Visibility;
  hasPortfolio: boolean;
  commits: number;
  merges: number;
  /** UTC dates, YYYY-MM-DD */
  first: string;
  last: string;
  activeDays: number;
  linesAdded: number;
  linesRemoved: number;
  code: CodeCount;
  releases: { count: number; latest: string | null };
  /** commits per UTC day */
  daily: Record<string, number>;
  /** GitHub's byte-based /languages, kept as a cross-check only */
  githubLanguages: Record<string, number>;
}

export interface SpeedStory {
  slug: string;
  title: string;
  /** most commits inside any 24-hour window */
  commits: number;
  /** first → last of those commits, hours, floored to 0.1 */
  hours: number;
  from: string;
  to: string;
}

export interface Stats {
  schema: 2;
  generatedAt: string;
  source: Source;
  sourceNote: string;
  window: { from: string; to: string; days: number };
  totals: {
    projects: number;
    commits: number;
    merges: number;
    activeDays: number;
    testsDeclared: number;
    linesAdded: number;
    linesRemoved: number;
    /** code + tests lines at HEAD across projects */
    linesToday: number;
    releases: number;
  };
  streak: { days: number; from: string; to: string };
  busiestDay: { date: string; commits: number; byProject: Record<string, number> };
  /** 7 rows (Mon..Sun) × 24 columns (UTC hour) of commit counts */
  rhythm: number[][];
  calendar: { source: 'graphql' | 'commits'; total: number; days: { date: string; count: number }[] };
  /** one entry per window day: lines added/removed that day and the running net */
  linesOverTime: { date: string; added: number; removed: number; net: number }[];
  projects: Project[];
  speed: SpeedStory[];
  /** null until each reaches its threshold in config/site.ts */
  social: { stars: number | null; followers: number | null };
  exclusions: string[];
}

/** A cheap structural check, used on anything loaded from outside (the live site, the seed). */
export function isStats(x: unknown): x is Stats {
  const s = x as Stats;
  return (
    !!s &&
    s.schema === 2 &&
    typeof s.generatedAt === 'string' &&
    ['live', 'last-good', 'seed'].includes(s.source) &&
    !!s.window && typeof s.window.days === 'number' &&
    !!s.totals && typeof s.totals.commits === 'number' &&
    Array.isArray(s.projects) && s.projects.length > 0 &&
    Array.isArray(s.rhythm) && s.rhythm.length === 7 &&
    !!s.calendar && Array.isArray(s.calendar.days) &&
    Array.isArray(s.speed)
  );
}
