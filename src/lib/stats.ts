// The page's one entry point to the numbers: data/generated/stats.json (written by scripts/build-data.ts before every
// build), else the committed seed (e.g. `astro dev` before the data step has run). Build time only.
import seed from '../../data/seed/stats.json';
import { isStats, type Stats } from './stats-schema';

const generated = import.meta.glob<{ default: unknown }>('../../data/generated/stats.json', { eager: true });
const g = Object.values(generated)[0]?.default;

export const stats: Stats = isStats(g) ? g : ({ ...(seed as unknown as Stats), source: 'seed' } as Stats);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "8 Nov" (UTC) */
export const fmtDay = (iso: string): string => {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
export const fmtNum = (n: number): string => n.toLocaleString('en-GB');

/** "Updated 28 Nov 2026, 18:22 UTC" plus a note when the data isn't live. */
export function updatedStamp(s: Stats = stats): { text: string; note: string | null; iso: string } {
  const d = new Date(s.generatedAt);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const note = s.source === 'live' ? null : s.source === 'last-good' ? '(using last good data)' : '(using seed data from local git)';
  return { text: `Updated ${fmtDay(s.generatedAt)} ${d.getUTCFullYear()}, ${hh}:${mm} UTC`, note, iso: s.generatedAt };
}
