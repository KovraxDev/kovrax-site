// Deterministic printed-landscape geometry: ridge silhouettes with engraved contour bands, and a contour-map ground.
// Pure functions; served as static SVG files by src/pages/terrain/*.svg.ts so the HTML stays small.
import { C } from './tokens';
import { contourPaths } from './contours';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Height of a ridge at x: a few seeded sine octaves, 0..1. */
function ridgeFn(seed: number) {
  const r = rng(seed);
  const oct = Array.from({ length: 5 }, (_, i) => ({ f: (0.0009 + r() * 0.0006) * 2 ** i, a: 0.55 / 1.8 ** i, p: r() * 1000 }));
  return (x: number) => {
    let v = 0;
    for (const o of oct) v += o.a * (0.5 + 0.5 * Math.sin(x * o.f + o.p));
    return v;
  };
}

export interface RidgeOpts { width: number; height: number; seed: number; amp: number; bands: number; fill: string; ink: string; hatch: boolean }

/** One ridge layer: paper-filled silhouette, inked crest, parallel contour bands below the crest, optional hatching. */
export function ridgeSvg(o: RidgeOpts): string {
  const f = ridgeFn(o.seed);
  const step = 16;
  const base = o.height; // bottom
  const top = (x: number) => base - o.amp * (0.25 + 0.75 * f(x));
  const pts: string[] = [];
  for (let x = 0; x <= o.width; x += step) pts.push(`${x} ${top(x).toFixed(1)}`);
  const crest = `M${pts.join('L')}`;
  const shape = `${crest}L${o.width} ${base}L0 ${base}Z`;
  const bands: string[] = [];
  for (let b = 1; b <= o.bands; b++) {
    const off = b * b * 5 + b * 8; // bands get further apart lower down, like a slope flattening
    const bp: string[] = [];
    for (let x = 0; x <= o.width; x += step) bp.push(`${x} ${(top(x) + off).toFixed(1)}`);
    bands.push(`M${bp.join('L')}`);
  }
  const id = `r${o.seed}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${base}" viewBox="0 0 ${o.width} ${base}">
<defs><clipPath id="${id}c"><path d="${shape}"/></clipPath>
<pattern id="${id}h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><path d="M0 0V7" stroke="${o.ink}" stroke-width="0.9" opacity="0.35"/></pattern></defs>
<path d="${shape}" fill="${o.fill}"/>
<g clip-path="url(#${id}c)" fill="none" stroke="${o.ink}" stroke-width="1.1" opacity="0.55">${bands.map((d) => `<path d="${d}"/>`).join('')}</g>
${o.hatch ? `<path d="${shape}" fill="url(#${id}h)" clip-path="url(#${id}c)"/>` : ''}
<path d="${crest}" fill="none" stroke="${o.ink}" stroke-width="2.2" stroke-linejoin="round"/>
</svg>`;
}

/** Contour-map ground tile: several hills of concentric rings, seamless enough to repeat on a receding plane. */
export function groundSvg(w: number, h: number): string {
  const hills = [
    { cx: 0.2, cy: 0.3, seed: 3, rings: 9 },
    { cx: 0.7, cy: 0.6, seed: 9, rings: 11 },
    { cx: 0.45, cy: 0.85, seed: 17, rings: 7 },
  ];
  const paths = hills.flatMap((hl) =>
    contourPaths({ width: w * 0.7, height: h * 0.7, rings: hl.rings, seed: hl.seed }).map(
      (d) => `<path transform="translate(${w * hl.cx - w * 0.35} ${h * hl.cy - h * 0.35})" d="${d}"/>`,
    ),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect width="${w}" height="${h}" fill="${C.paper2}"/>
<g fill="none" stroke="${C.ink3}" stroke-width="1.4" opacity="0.6">${paths.join('')}</g>
</svg>`;
}

export const RIDGES = [
  // far → near: depth z, seed, amplitude, bands, fill, hatch
  { z: -2600, seed: 41, amp: 380, bands: 3, fill: C.paper3, hatch: false },
  { z: -1500, seed: 7, amp: 330, bands: 5, fill: '#ddd7c8', hatch: false },
  { z: -800, seed: 19, amp: 260, bands: 6, fill: C.paper2, hatch: true },
  { z: -320, seed: 29, amp: 170, bands: 5, fill: C.paper, hatch: true },
] as const;
