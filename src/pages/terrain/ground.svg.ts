// Contour-map ground tile for the receding landscape floor (prerendered to /terrain/ground.svg).
import type { APIRoute } from 'astro';
import { groundSvg } from '../../lib/terrain';

export const GET: APIRoute = () =>
  new Response(groundSvg(1600, 1100), { headers: { 'content-type': 'image/svg+xml' } });
