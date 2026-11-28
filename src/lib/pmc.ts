// Build-time geometry for the Stride PMC chart (fitness CTL, fatigue ATL, form TSB). Pure, no DOM.
import { scaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';

export interface PmcDay { d: string; load: number | null; ctl: number | null; atl: number | null; tsb: number | null }

export const VIEW = { w: 1000, h: 400, top: 16, mainBottom: 268, tsbTop: 296, tsbBottom: 392 } as const;

export function pmcGeometry(days: PmcDay[]) {
  const n = days.length;
  const x = scaleLinear().domain([0, n - 1]).range([0, VIEW.w]);
  const maxY = Math.max(...days.flatMap((p) => [p.ctl ?? 0, p.atl ?? 0]));
  const yTop = Math.ceil((maxY * 1.08) / 10) * 10;
  const y = scaleLinear().domain([0, yTop]).range([VIEW.mainBottom, VIEW.top]);
  const tsbMax = Math.ceil(Math.max(...days.map((p) => Math.abs(p.tsb ?? 0))) / 5) * 5;
  const mid = (VIEW.tsbTop + VIEW.tsbBottom) / 2;
  const t = scaleLinear().domain([-tsbMax, tsbMax]).range([VIEW.tsbBottom, VIEW.tsbTop]);
  const maxLoad = Math.max(...days.map((p) => p.load ?? 0));
  const loadH = scaleLinear().domain([0, maxLoad]).range([0, (VIEW.mainBottom - VIEW.top) * 0.16]);

  const lineOf = (k: 'ctl' | 'atl') =>
    line<PmcDay>()
      .defined((p) => p[k] != null)
      .x((_, i) => x(i))
      .y((p) => y(p[k]!))
      .curve(curveMonotoneX)(days) ?? '';
  const tsbArea =
    area<PmcDay>()
      .defined((p) => p.tsb != null)
      .x((_, i) => x(i))
      .y0(mid)
      .y1((p) => t(p.tsb!))
      .curve(curveMonotoneX)(days) ?? '';
  const loadBars = days
    .map((p, i) => (p.load ? `M${x(i).toFixed(1)} ${VIEW.mainBottom}v${(-loadH(p.load)).toFixed(1)}` : ''))
    .join('');

  // month ticks at the 1st of each month
  const months = days
    .map((p, i) => ({ i, d: p.d }))
    .filter((m) => m.d.endsWith('-01'))
    .map((m) => ({
      pct: (x(m.i) / VIEW.w) * 100,
      label: new Date(m.d + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
    }));
  const yTicks = y.ticks(4).map((v) => ({ v, pct: (y(v) / VIEW.h) * 100 }));

  return { ctl: lineOf('ctl'), atl: lineOf('atl'), tsbArea, loadBars, mid, months, yTicks, tsbMax };
}
