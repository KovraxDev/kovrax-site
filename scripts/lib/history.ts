// Derivations from commit records: window, active days, streaks, busiest day, rhythm, lines over time, speed stories.
// Pure. All dates are UTC. A commit record carries no message, SHA or file name: privacy by construction.

export interface CommitRec {
  project: string;
  /** ISO 8601 author date */
  at: string;
  merge: boolean;
  /** lines after exclusions; null for merges (their diff repeats the merged branch's commits) */
  additions: number | null;
  deletions: number | null;
}

const DAY = 86_400_000;

export const dayOf = (iso: string): string => new Date(iso).toISOString().slice(0, 10);
const dayNum = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;
const numDay = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

/** Every day from `from` to `to`, inclusive. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let n = dayNum(from); n <= dayNum(to); n++) out.push(numDay(n));
  return out;
}

/** Floor to one decimal, so a figure is never rounded up. */
export const floor1 = (x: number): number => Math.floor(x * 10 + 1e-9) / 10;

export function longestStreak(days: Iterable<string>): { days: number; from: string; to: string } {
  const nums = [...new Set(days)].map(dayNum).sort((a, b) => a - b);
  if (nums.length === 0) return { days: 0, from: '', to: '' };
  let best = { len: 1, start: nums[0]! };
  let start = nums[0]!;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[i - 1]! + 1) start = nums[i]!;
    const len = nums[i]! - start + 1;
    if (len > best.len) best = { len, start };
  }
  return { days: best.len, from: numDay(best.start), to: numDay(best.start + best.len - 1) };
}

/** The most commits inside any window of `span` ms; ties go to the tighter cluster. Times need not be sorted. */
export function densestWindow(times: number[], span = DAY): { count: number; from: number; to: number } {
  const t = [...times].sort((a, b) => a - b);
  let best = { count: 0, from: 0, to: 0 };
  let i = 0;
  for (let j = 0; j < t.length; j++) {
    while (t[j]! - t[i]! > span) i++;
    const count = j - i + 1;
    const width = t[j]! - t[i]!;
    if (count > best.count || (count === best.count && width < best.to - best.from)) best = { count, from: t[i]!, to: t[j]! };
  }
  return best;
}

export interface ProjectHistory {
  commits: number;
  merges: number;
  first: string;
  last: string;
  activeDays: number;
  linesAdded: number;
  linesRemoved: number;
  daily: Record<string, number>;
  speed: { commits: number; hours: number; from: string; to: string };
}

export function projectHistory(commits: CommitRec[]): ProjectHistory {
  const daily: Record<string, number> = {};
  let added = 0;
  let removed = 0;
  let merges = 0;
  for (const c of commits) {
    const d = dayOf(c.at);
    daily[d] = (daily[d] ?? 0) + 1;
    if (c.merge) merges++;
    added += c.additions ?? 0;
    removed += c.deletions ?? 0;
  }
  const days = Object.keys(daily).sort();
  const w = densestWindow(commits.map((c) => Date.parse(c.at)));
  return {
    commits: commits.length,
    merges,
    first: days[0] ?? '',
    last: days.at(-1) ?? '',
    activeDays: days.length,
    linesAdded: added,
    linesRemoved: removed,
    daily: Object.fromEntries(days.map((d) => [d, daily[d]!])),
    speed: {
      commits: w.count,
      hours: floor1((w.to - w.from) / 3_600_000),
      from: w.count ? new Date(w.from).toISOString() : '',
      to: w.count ? new Date(w.to).toISOString() : '',
    },
  };
}

export interface Overall {
  window: { from: string; to: string; days: number };
  commits: number;
  merges: number;
  activeDays: number;
  linesAdded: number;
  linesRemoved: number;
  streak: { days: number; from: string; to: string };
  busiestDay: { date: string; commits: number; byProject: Record<string, number> };
  rhythm: number[][];
  linesOverTime: { date: string; added: number; removed: number; net: number }[];
}

export function overall(commits: CommitRec[]): Overall {
  const days = [...new Set(commits.map((c) => dayOf(c.at)))].sort();
  const from = days[0] ?? '';
  const to = days.at(-1) ?? '';
  const byDay = new Map<string, { n: number; byProject: Record<string, number>; added: number; removed: number }>();
  const rhythm = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  let added = 0;
  let removed = 0;
  let merges = 0;
  for (const c of commits) {
    const d = dayOf(c.at);
    const e = byDay.get(d) ?? { n: 0, byProject: {}, added: 0, removed: 0 };
    e.n++;
    e.byProject[c.project] = (e.byProject[c.project] ?? 0) + 1;
    e.added += c.additions ?? 0;
    e.removed += c.deletions ?? 0;
    byDay.set(d, e);
    const t = new Date(c.at);
    rhythm[(t.getUTCDay() + 6) % 7]![t.getUTCHours()]!++;
    added += c.additions ?? 0;
    removed += c.deletions ?? 0;
    if (c.merge) merges++;
  }
  let busiest = { date: '', commits: 0, byProject: {} as Record<string, number> };
  for (const d of days) {
    const e = byDay.get(d)!;
    if (e.n > busiest.commits) busiest = { date: d, commits: e.n, byProject: e.byProject };
  }
  let net = 0;
  const linesOverTime = from
    ? daysBetween(from, to).map((date) => {
        const e = byDay.get(date);
        net += (e?.added ?? 0) - (e?.removed ?? 0);
        return { date, added: e?.added ?? 0, removed: e?.removed ?? 0, net };
      })
    : [];
  return {
    window: { from, to, days: from ? dayNum(to) - dayNum(from) + 1 : 0 },
    commits: commits.length,
    merges,
    activeDays: days.length,
    linesAdded: added,
    linesRemoved: removed,
    streak: longestStreak(days),
    busiestDay: busiest,
    rhythm,
    linesOverTime,
  };
}

/** A year of day cells ending on `end` (53 whole weeks, Monday first), counted from commits. */
export function calendarFromCommits(commits: CommitRec[], end: string): { date: string; count: number }[] {
  const endN = dayNum(end);
  const endDow = (new Date(endN * DAY).getUTCDay() + 6) % 7;
  const startN = endN - endDow - 52 * 7;
  const counts = new Map<string, number>();
  for (const c of commits) counts.set(dayOf(c.at), (counts.get(dayOf(c.at)) ?? 0) + 1);
  const out: { date: string; count: number }[] = [];
  for (let n = startN; n <= endN; n++) out.push({ date: numDay(n), count: counts.get(numDay(n)) ?? 0 });
  return out;
}

/** `git log --numstat` paths for renames: "a => b" and "dir/{a => b}/x" resolve to the new path. */
export function numstatPath(p: string): string {
  const brace = p.match(/^(.*)\{(.*) => (.*)\}(.*)$/);
  if (brace) return (brace[1]! + brace[3]! + brace[4]!).replace(/\/\//g, '/');
  const arrow = p.indexOf(' => ');
  return arrow >= 0 ? p.slice(arrow + 4) : p;
}

/** Parse `git log --numstat --format="%x1e%aI %P"` into commit records, applying the exclusions. */
export function parseNumstatLog(text: string, project: string, exclude: (p: string) => boolean): CommitRec[] {
  return text
    .split('\x1e')
    .filter((b) => b.trim())
    .map((block) => {
      const [head = '', ...rest] = block.split('\n');
      const [at = '', ...parents] = head.trim().split(' ');
      const merge = parents.filter(Boolean).length > 1;
      let a = 0;
      let d = 0;
      for (const line of rest) {
        const m = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
        if (!m || m[1] === '-' || exclude(numstatPath(m[3]!))) continue;
        a += Number(m[1]);
        d += Number(m[2]);
      }
      return { project, at: new Date(at).toISOString(), merge, additions: merge ? null : a, deletions: merge ? null : d };
    });
}
