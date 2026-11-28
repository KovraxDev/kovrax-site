// /data/stats.json: the numbers this build used. The next build fetches it as its "last good" fallback.
// It holds only what the page already shows (privacy filter applied in scripts/lib/assemble.ts).
import { stats } from '../../lib/stats';

export function GET(): Response {
  return new Response(JSON.stringify(stats), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
