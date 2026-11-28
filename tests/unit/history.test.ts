import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeExcluder } from '../../scripts/lib/glob.ts';
import {
  calendarFromCommits,
  daysBetween,
  densestWindow,
  floor1,
  longestStreak,
  numstatPath,
  overall,
  parseNumstatLog,
  projectHistory,
  type CommitRec,
} from '../../scripts/lib/history.ts';

const c = (project: string, at: string, additions = 10, deletions = 1, merge = false): CommitRec => ({
  project,
  at,
  merge,
  additions: merge ? null : additions,
  deletions: merge ? null : deletions,
});
const H = 3_600_000;

describe('small helpers', () => {
  it('floor1 never rounds up', () => {
    assert.equal(floor1(20.517), 20.5);
    assert.equal(floor1(20.59999), 20.5);
    assert.equal(floor1(3.6), 3.6);
    assert.equal(floor1(0.04), 0);
  });
  it('daysBetween is inclusive and crosses months', () => {
    assert.deepEqual(daysBetween('2026-11-29', '2026-12-02'), ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
    assert.equal(daysBetween('2026-11-08', '2026-11-28').length, 21);
  });
  it('longestStreak finds the longest run of consecutive days', () => {
    assert.deepEqual(longestStreak(['2026-11-08', '2026-11-09', '2026-11-10', '2026-11-15', '2026-11-16']), { days: 3, from: '2026-11-08', to: '2026-11-10' });
    assert.deepEqual(longestStreak(['2026-11-30', '2026-12-01', '2026-11-30']), { days: 2, from: '2026-11-30', to: '2026-12-01' });
    assert.deepEqual(longestStreak([]), { days: 0, from: '', to: '' });
  });
  it('densestWindow: most commits in any 24 h, tightest on ties', () => {
    const t0 = Date.parse('2026-11-27T19:21:52Z');
    const w = densestWindow([t0, t0 + 2 * H, t0 + 20.5 * H, t0 + 30 * H]);
    assert.equal(w.count, 3);
    assert.equal(w.to - w.from, 20.5 * H);
    const tie = densestWindow([0, 10 * H, 40 * H, 41 * H]);
    assert.equal(tie.count, 2);
    assert.equal(tie.to - tie.from, 1 * H);
    assert.equal(densestWindow([]).count, 0);
  });
  it('numstatPath resolves renames to the new path', () => {
    assert.equal(numstatPath('src/{old => new}/a.py'), 'src/new/a.py');
    assert.equal(numstatPath('src/{ => sub}/a.py'), 'src/sub/a.py');
    assert.equal(numstatPath('a.txt => b.txt'), 'b.txt');
    assert.equal(numstatPath('plain/path.kt'), 'plain/path.kt');
  });
});

describe('projectHistory', () => {
  it('totals one repo and finds its speed story', () => {
    const h = projectHistory([
      c('m', '2026-11-27T19:21:52Z', 100, 5),
      c('m', '2026-11-27T23:00:00Z', 50, 0),
      c('m', '2026-11-28T15:52:55Z', 20, 10),
      c('m', '2026-11-28T16:00:00Z', 0, 0, true),
    ]);
    assert.equal(h.commits, 4);
    assert.equal(h.merges, 1);
    assert.equal(h.linesAdded, 170);
    assert.equal(h.linesRemoved, 15);
    assert.equal(h.activeDays, 2);
    assert.deepEqual(h.daily, { '2026-11-27': 2, '2026-11-28': 2 });
    assert.equal(h.speed.commits, 4);
    assert.equal(h.speed.hours, 20.6); // 19:21:52 → 16:00:00 = 20.635 h, floored
  });
});

describe('overall', () => {
  const commits = [
    c('a', '2026-11-08T20:10:00Z', 5, 1),
    c('a', '2026-11-09T20:30:00Z', 5, 1),
    c('b', '2026-11-09T21:00:00Z', 5, 1),
    c('b', '2026-11-10T08:00:00Z', 5, 1),
    c('a', '2026-11-12T20:00:00Z', 5, 1),
  ];
  const o = overall(commits);
  it('window, active days, streak and busiest day', () => {
    assert.deepEqual(o.window, { from: '2026-11-08', to: '2026-11-12', days: 5 });
    assert.equal(o.activeDays, 4);
    assert.deepEqual(o.streak, { days: 3, from: '2026-11-08', to: '2026-11-10' });
    assert.deepEqual(o.busiestDay, { date: '2026-11-09', commits: 2, byProject: { a: 1, b: 1 } });
  });
  it('rhythm is Monday-first weekday × UTC hour', () => {
    // 8 Nov 2026 is a Sunday → row 6; 9 Nov Monday → row 0
    assert.equal(o.rhythm[6]![20], 1);
    assert.equal(o.rhythm[0]![20], 1);
    assert.equal(o.rhythm[0]![21], 1);
    assert.equal(o.rhythm.flat().reduce((x, y) => x + y, 0), 5);
  });
  it('lines over time covers every window day with a running net', () => {
    assert.equal(o.linesOverTime.length, 5);
    assert.deepEqual(o.linesOverTime[3], { date: '2026-11-11', added: 0, removed: 0, net: 16 });
    assert.equal(o.linesOverTime.at(-1)!.net, 20);
  });
  it('handles no commits', () => {
    const e = overall([]);
    assert.equal(e.window.days, 0);
    assert.equal(e.linesOverTime.length, 0);
  });
});

describe('calendarFromCommits', () => {
  it('is 53 weeks, Monday first, ending on the given day', () => {
    const cal = calendarFromCommits([c('a', '2026-11-28T10:00:00Z'), c('a', '2026-11-28T11:00:00Z')], '2026-11-28');
    assert.equal(cal.at(-1)!.date, '2026-11-28');
    assert.equal(cal.at(-1)!.count, 2);
    assert.equal(new Date(cal[0]!.date).getUTCDay(), 1); // a Monday
    assert.equal(cal.length, 52 * 7 + 6); // 28 Nov 2026 is a Saturday (index 5) → 52 weeks + 6 days
  });
});

describe('parseNumstatLog', () => {
  it('reads git log output, applies exclusions, nulls merge lines', () => {
    const text =
      '\x1e2026-11-28T17:01:26+00:00 aaa\n\n12\t3\tsrc/A.java\n400\t0\tpackage-lock.json\n-\t-\tlogo.png\n' +
      '\x1e2026-11-28T18:01:17+01:00 bbb ccc\n\n' +
      '\x1e2026-11-28T18:30:00Z ddd\n\n5\t5\tsrc/{Old => New}.java\n';
    const recs = parseNumstatLog(text, 'sb', makeExcluder(['**/*lock.json']));
    assert.equal(recs.length, 3);
    assert.deepEqual(recs[0], { project: 'sb', at: '2026-11-28T17:01:26.000Z', merge: false, additions: 12, deletions: 3 });
    assert.deepEqual(recs[1], { project: 'sb', at: '2026-11-28T17:01:17.000Z', merge: true, additions: null, deletions: null });
    assert.equal(recs[2]!.additions, 5);
  });
});

describe('book geometry', async () => {
  const g = await import('../../src/lib/reveal-geometry.ts');
  it('heatmap levels, window flags and Monday-first lead', () => {
    const days = [
      { date: '2026-11-08', count: 0 }, // Sunday → lead 6
      { date: '2026-11-09', count: 4 },
      { date: '2026-11-10', count: 1 },
    ];
    const h = g.heatmap(days, { from: '2026-11-09', to: '2026-11-10', days: 2 });
    assert.equal(h.lead, 6);
    assert.deepEqual(h.cells.map((c) => [c.lv, c.win]), [[0, false], [4, true], [1, true]]);
    assert.equal(h.cols, 2);
  });
  it('rhythm dots: area ∝ commits, empty stays 0', () => {
    const r = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
    r[2]![20] = 4;
    r[2]![21] = 1;
    const out = g.rhythmGrid(r);
    assert.equal(out.rows[2]!.cells[20], 1);
    assert.equal(out.rows[2]!.cells[21], 0.5);
    assert.equal(out.peakDay, 'Wednesdays');
  });
  it('language rows: bars relative to the biggest project, four fills then other', () => {
    const p = (title: string, byLanguage: Record<string, number>) => ({ title, code: { byLanguage } }) as never;
    const out = g.languageRows([p('A', { Python: 100, CSS: 10 }), p('B', { Java: 50, Kotlin: 5, SQL: 1, Shell: 1, GLSL: 1 })]);
    assert.equal(out.rows[0]!.title, 'A');
    assert.equal(out.rows[0]!.width, 1);
    assert.equal(out.rows[1]!.width, 0.53);
    assert.deepEqual(out.key.map((k) => k.label).slice(0, 4), ['Python', 'Java', 'CSS', 'Kotlin']);
    assert.equal(out.rows[1]!.segs.at(-1)!.fill, 4);
  });
  it('window grid and weekday totals', () => {
    const w = g.windowGrid([{ date: '2026-11-09', count: 3 }], { from: '2026-11-08', to: '2026-11-10', days: 3 });
    assert.equal(w.lead, 6);
    assert.deepEqual(w.cells.map((c) => c.count), [0, 3, 0]);
    const r = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
    r[0]![1] = 2;
    r[6]![5] = 4;
    assert.deepEqual(g.weekdayTotals(r).map((t) => t.w), [0.5, 0, 0, 0, 0, 0, 1]);
  });
});
