// Build-time layout maths for the spec sheet (Reveal.astro): calendar cells, rhythm dots, language bars, timeline lanes.
// Pure functions of stats.json, unit-tested in tests/unit/reveal.test.ts.
import type { Project, Stats } from './stats-schema';

const DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const num = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
const round2 = (x: number) => Math.round(x * 100) / 100;

export function daysOf(from: string, to: string): string[] {
  const out: string[] = [];
  if (!from || !to) return out;
  for (let n = num(from); n <= num(to); n++) out.push(iso(n));
  return out;
}

/** Calendar cells in column-major order (Monday first), with `lead` blank cells before the first day. Level 0–4. */
export function heatmap(days: { date: string; count: number }[], win: Stats['window']) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const max = Math.max(1, ...sorted.map((d) => d.count));
  const lead = sorted.length ? (new Date(num(sorted[0]!.date) * DAY).getUTCDay() + 6) % 7 : 0;
  const cells = sorted.map((d) => ({
    date: d.date,
    lv: d.count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((4 * d.count) / max))),
    win: d.date >= win.from && d.date <= win.to,
  }));
  const months: { col: number; label: string }[] = [];
  sorted.forEach((d, i) => {
    if (d.date.endsWith('-01') || i === 0) {
      const col = Math.floor((i + lead) / 7);
      const label = MONTHS[Number(d.date.slice(5, 7)) - 1]!;
      // skip a label that would crowd the previous one
      if (!months.length || col - months.at(-1)!.col >= 3) months.push({ col, label });
    }
  });
  return { cells, lead, cols: Math.ceil((sorted.length + lead) / 7), months, max };
}

/** Rhythm dots: k = sqrt(count / max), so dot AREA is proportional to commits. */
export function rhythmGrid(rhythm: number[][]) {
  const max = Math.max(1, ...rhythm.flat());
  const rows = rhythm.map((r, i) => ({ day: WEEKDAYS[i]!, cells: r.map((v) => (v === 0 ? 0 : round2(Math.sqrt(v / max)))) }));
  const perDay = rhythm.map((r) => r.reduce((a, b) => a + b, 0));
  const peak = perDay.indexOf(Math.max(...perDay));
  return {
    rows,
    hours: Array.from({ length: 24 }, (_, h) => (h % 6 === 0 ? String(h).padStart(2, '0') : '')),
    peakDay: ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][peak]!,
  };
}

/**
 * One printed bar per project; length ∝ the project's code + test lines, segments by language.
 * Fills are given by overall rank (the four biggest languages get their own; the rest share "other").
 */
export function languageRows(projects: Project[]) {
  const overall: Record<string, number> = {};
  for (const p of projects) for (const [l, n] of Object.entries(p.code.byLanguage)) overall[l] = (overall[l] ?? 0) + n;
  const ranked = Object.entries(overall).sort((a, b) => b[1] - a[1]).map(([l]) => l);
  const top = ranked.slice(0, 4);
  const fillOf = (l: string) => (top.includes(l) ? top.indexOf(l) : 4);
  const others = ranked.slice(4);
  const rows = projects.map((p) => {
    const segs: { lang: string; lines: number; fill: number }[] = [];
    let other = 0;
    for (const [lang, lines] of Object.entries(p.code.byLanguage).sort((a, b) => fillOf(a[0]) - fillOf(b[0]) || b[1] - a[1])) {
      if (fillOf(lang) < 4) segs.push({ lang, lines, fill: fillOf(lang) });
      else other += lines;
    }
    if (other) segs.push({ lang: `Other (${others.filter((l) => p.code.byLanguage[l]).join(', ')})`, lines: other, fill: 4 });
    return { title: p.title, total: segs.reduce((a, s) => a + s.lines, 0), segs, width: 0 };
  });
  const max = Math.max(1, ...rows.map((r) => r.total));
  for (const r of rows) r.width = round2(r.total / max);
  rows.sort((a, b) => b.total - a.total);
  const key = [...top.map((l, i) => ({ fill: i, label: l })), ...(others.length ? [{ fill: 4, label: `Other: ${others.join(', ')}` }] : [])];
  return { rows, key, max };
}

/** Timeline lanes over the window days (1-based grid columns), plus the cumulative net-lines path. */
export function timeline(projects: Project[], winDays: string[], linesOverTime: Stats['linesOverTime']) {
  const col = new Map(winDays.map((d, i) => [d, i + 1]));
  const max = Math.max(1, ...projects.flatMap((p) => Object.values(p.daily)));
  const fmt = (d: string) => `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
  const rows = projects
    .map((p) => ({
      title: p.title,
      commits: p.commits,
      private: p.visibility === 'private',
      range: p.first === p.last ? fmt(p.first) : `${fmt(p.first)} – ${fmt(p.last)}`,
      firstCol: col.get(p.first) ?? 1,
      lastCol: col.get(p.last) ?? winDays.length,
      dots: Object.entries(p.daily)
        .filter(([d]) => col.has(d))
        .map(([d, n]) => ({ col: col.get(d)!, k: round2(Math.sqrt(n / max)) })),
    }))
    .sort((a, b) => a.firstCol - b.firstCol);

  // net-lines step line in a 100-wide box per day, 40 high
  const netW = Math.max(1, winDays.length) * 100;
  const peak = Math.max(1, ...linesOverTime.map((d) => d.net));
  const y = (v: number) => round2(40 - (Math.max(0, v) / peak) * 38);
  let path = `M0 40`;
  linesOverTime.forEach((d, i) => {
    path += ` L${i * 100} ${y(d.net)} L${(i + 1) * 100} ${y(d.net)}`;
  });
  return { rows, netPath: path, netW };
}

/** The window's days, magnified: Monday-first weeks with blanks before the first day. */
export function windowGrid(days: { date: string; count: number }[], win: Stats['window']) {
  const byDate = new Map(days.map((d) => [d.date, d.count]));
  const list = daysOf(win.from, win.to).map((date) => ({ date, count: byDate.get(date) ?? 0, day: Number(date.slice(8, 10)) }));
  const max = Math.max(1, ...list.map((d) => d.count));
  const lead = list.length ? (new Date(num(list[0]!.date) * DAY).getUTCDay() + 6) % 7 : 0;
  return {
    lead,
    max,
    cells: list.map((d) => ({ ...d, lv: d.count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((4 * d.count) / max))) })),
    weekdays: WEEKDAYS.map((w) => w.slice(0, 1)),
  };
}

/** Commits per weekday (Mon..Sun), for bars. */
export function weekdayTotals(rhythm: number[][]) {
  const totals = rhythm.map((r, i) => ({ day: WEEKDAYS[i]!, n: r.reduce((a, b) => a + b, 0) }));
  const max = Math.max(1, ...totals.map((t) => t.n));
  return totals.map((t) => ({ ...t, w: round2(t.n / max) }));
}

/** Code + test lines per language across all projects, biggest first. */
export function languageTotals(projects: Project[]) {
  const all: Record<string, number> = {};
  for (const p of projects) for (const [l, n] of Object.entries(p.code.byLanguage)) all[l] = (all[l] ?? 0) + n;
  return Object.entries(all).sort((a, b) => b[1] - a[1]).map(([lang, lines]) => ({ lang, lines }));
}
