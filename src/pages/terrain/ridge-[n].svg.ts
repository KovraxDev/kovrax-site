// Static ridge layers for the landscape (prerendered to /terrain/ridge-0.svg … ridge-3.svg).
import type { APIRoute, GetStaticPaths } from 'astro';
import { ridgeSvg, RIDGES } from '../../lib/terrain';
import { C } from '../../lib/tokens';

export const RIDGE_W = 10000; // the journey is long since the museum stop (M2)
export const RIDGE_H = 700;

export const getStaticPaths: GetStaticPaths = () => RIDGES.map((_, n) => ({ params: { n: String(n) } }));

export const GET: APIRoute = ({ params }) => {
  const r = RIDGES[Number(params.n)]!;
  const svg = ridgeSvg({ width: RIDGE_W, height: RIDGE_H, seed: r.seed, amp: r.amp, bands: r.bands, fill: r.fill, ink: C.stroke, hatch: r.hatch });
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml' } });
};
