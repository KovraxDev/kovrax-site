// JS mirror of src/styles/tokens.css for SVG, canvas and GSAP. Keep in sync (a unit test compares them in M1).
export const C = {
  ink: '#060b1f',
  n1: '#0b1638',
  n2: '#11245e',
  n3: '#1a3a8a',
  accent: '#2870bd',
  accentLabel: '#276db8',
  sky: '#6fb1f2',
  ice: '#e8f0ff',
  ice2: '#b3c2e0',
  ice3: '#7f93bd',
  good: '#5fd08a',
  warn: '#e8b04b',
  bad: '#f0645c',
  line: '#2a4a9a',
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
