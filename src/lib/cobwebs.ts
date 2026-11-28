// Build-time cobwebs: radial spokes plus sagging spiral threads, from a seeded random so every build draws the same
// webs. Each web is its own small SVG (so the gust can move it as one composited element).

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (x: number) => Math.round(x * 10) / 10;

export interface Web {
  /** anchor position in the parent's coordinates */
  x: number;
  y: number;
  R: number;
  d: string;
}

/** A quadrant-ish web anchored at (x, y), fanning between angles a0..a1 (degrees, SVG: 0 = right, 90 = down). */
export function web(x: number, y: number, R: number, a0: number, a1: number, seed: number, spokes = 7, rings = 6): Web {
  const rand = rng(seed);
  const ang = Array.from({ length: spokes }, (_, i) => ((a0 + ((a1 - a0) * i) / (spokes - 1) + (rand() - 0.5) * 6) * Math.PI) / 180);
  const len = ang.map(() => R * (0.78 + rand() * 0.22));
  let d = '';
  ang.forEach((a, i) => {
    d += `M0 0L${r1(Math.cos(a) * len[i]!)} ${r1(Math.sin(a) * len[i]!)}`;
  });
  for (let k = 1; k <= rings; k++) {
    const f = (k / (rings + 0.6)) * (0.9 + rand() * 0.15);
    for (let i = 0; i < spokes - 1; i++) {
      if (rand() < 0.08) continue; // a broken thread here and there
      const ra = Math.min(len[i]!, R * f);
      const rb = Math.min(len[i + 1]!, R * f * (0.95 + rand() * 0.1));
      const am = (ang[i]! + ang[i + 1]!) / 2;
      const sag = ((ra + rb) / 2) * (0.82 + rand() * 0.06);
      d += `M${r1(Math.cos(ang[i]!) * ra)} ${r1(Math.sin(ang[i]!) * ra)}Q${r1(Math.cos(am) * sag)} ${r1(Math.sin(am) * sag)} ${r1(Math.cos(ang[i + 1]!) * rb)} ${r1(Math.sin(ang[i + 1]!) * rb)}`;
    }
  }
  // a couple of loose strands drifting off the edge
  for (let s = 0; s < 2; s++) {
    const a = ang[Math.floor(rand() * spokes)]!;
    const L = len[0]! * (0.5 + rand() * 0.5);
    const ex = Math.cos(a) * L * 1.25;
    const ey = Math.sin(a) * L * 1.25 + 30;
    d += `M${r1(Math.cos(a) * L * 0.6)} ${r1(Math.sin(a) * L * 0.6)}Q${r1(ex * 0.8)} ${r1(ey + 20)} ${r1(ex)} ${r1(ey)}`;
  }
  return { x, y, R, d };
}

/** Dust specks for the gust to scatter: position and a flight vector, all seeded. */
export function specks(n: number, w: number, h: number, seed: number) {
  const rand = rng(seed);
  return Array.from({ length: n }, () => ({
    x: Math.round(rand() * w),
    y: Math.round(rand() * h),
    s: Math.round(3 + rand() * 6),
    dx: Math.round(500 + rand() * 900),
    dy: Math.round(-260 + rand() * 240),
    r: Math.round(rand() * 360),
  }));
}
