// Raw per-project data → the final stats.json object, with the privacy filter and thresholds applied. Pure.
import type { CodeCount, Project, Source, Stats, Visibility } from '../../src/lib/stats-schema.ts';
import { calendarFromCommits, overall, projectHistory, type CommitRec } from './history.ts';

export interface RawRelease {
  tag: string;
  draft: boolean;
  publishedAt: string | null;
}

export interface RawProject {
  slug: string;
  repo: string;
  title: string;
  visibility: Visibility;
  hasPortfolio: boolean;
  commits: CommitRec[];
  releases: RawRelease[];
  githubLanguages: Record<string, number>;
  code: CodeCount;
}

export interface AssembleInput {
  projects: RawProject[];
  generatedAt: string;
  source: Source;
  sourceNote: string;
  /** GraphQL contribution calendar, if it could be fetched */
  calendar?: { total: number; days: { date: string; count: number }[] } | null;
  social: { stars: number | null; followers: number | null };
  thresholds: { stars: number; followers: number };
  exclusions: readonly string[];
}

/** Show a number only once it reaches its threshold; below that it never leaves the build. */
export const gate = (n: number | null, min: number): number | null => (n != null && n >= min ? n : null);

export function assemble(input: AssembleInput): Stats {
  const all = input.projects.flatMap((p) => p.commits);
  const o = overall(all);

  const projects: Project[] = input.projects.map((p) => {
    const h = projectHistory(p.commits);
    const published = p.releases.filter((r) => !r.draft);
    const latest = [...published].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))[0];
    return {
      slug: p.slug,
      repo: p.repo,
      title: p.title,
      visibility: p.visibility,
      hasPortfolio: p.hasPortfolio,
      commits: h.commits,
      merges: h.merges,
      first: h.first,
      last: h.last,
      activeDays: h.activeDays,
      linesAdded: h.linesAdded,
      linesRemoved: h.linesRemoved,
      code: p.code,
      // private repos: totals only, so no tag names
      releases: { count: published.length, latest: p.visibility === 'public' ? (latest?.tag ?? null) : null },
      daily: h.daily,
      githubLanguages: p.githubLanguages,
    };
  });

  const speed = input.projects
    .map((p) => ({ p, s: projectHistory(p.commits).speed }))
    .filter(({ s }) => s.commits > 1)
    // private repos: dates only, never times of day
    .map(({ p, s }) => {
      const t = (iso: string) => (p.visibility === 'private' ? iso.slice(0, 10) : iso);
      return { slug: p.slug, title: p.title, commits: s.commits, hours: s.hours, from: t(s.from), to: t(s.to) };
    })
    .sort((a, b) => b.commits - a.commits);

  // GitHub's calendar only counts commits whose author email is linked to the account (and other rules), so it can
  // under-count badly. Use it only when it covers at least the commits in the window; else build it from commits.
  const inWindow = (days: { date: string; count: number }[]) =>
    days.filter((d) => d.date >= o.window.from && d.date <= o.window.to).reduce((a, d) => a + d.count, 0);
  const useGraphql = !!input.calendar && inWindow(input.calendar.days) >= o.commits;
  const calendar = useGraphql && input.calendar
    ? { source: 'graphql' as const, total: input.calendar.total, days: input.calendar.days }
    : (() => {
        const days = calendarFromCommits(all, o.window.to || input.generatedAt.slice(0, 10));
        return { source: 'commits' as const, total: days.reduce((a, d) => a + d.count, 0), days };
      })();

  return {
    schema: 2,
    generatedAt: input.generatedAt,
    source: input.source,
    sourceNote: input.sourceNote,
    window: o.window,
    totals: {
      projects: projects.length,
      commits: o.commits,
      merges: o.merges,
      activeDays: o.activeDays,
      testsDeclared: projects.reduce((a, p) => a + p.code.testsDeclared, 0),
      linesAdded: o.linesAdded,
      linesRemoved: o.linesRemoved,
      linesToday: projects.reduce((a, p) => a + p.code.code + p.code.tests, 0),
      releases: projects.reduce((a, p) => a + p.releases.count, 0),
    },
    streak: o.streak,
    busiestDay: o.busiestDay,
    rhythm: o.rhythm,
    calendar,
    linesOverTime: o.linesOverTime,
    projects,
    speed,
    social: {
      stars: gate(input.social.stars, input.thresholds.stars),
      followers: gate(input.social.followers, input.thresholds.followers),
    },
    exclusions: [...input.exclusions],
  };
}
