// JS mirror of src/styles/tokens.css for SVG, canvas and GSAP. Keep in sync.
export const C = {
  card: '#f8f6f1',
  paper: '#efebe2',
  paper2: '#e5e0d4',
  paper3: '#d6cfbf',
  ink: '#15130f',
  ink2: '#4a463f',
  ink3: '#6b665c',
  stroke: '#2a2722',
  rule: '#cfc8b8',
  spot: '#e0402a',
  spotLabel: '#bf3420',
  good: '#1a6e42',
  warn: '#8a5f00',
  bad: '#b3261e',
} as const;

export const MOTION = {
  hover: 0.15,
  press: 0.2,
  ease: 'power3.out', // GSAP equivalent of cubic-bezier(.2,.7,.2,1)
} as const;

export const PERSP = 1600;

/** Linear mix of two #rrggbb colours, t = 0 → a, 1 → b. Used for extruded type sides. */
export function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i]! - v) * t).toString(16).padStart(2, '0')).join('');
}
