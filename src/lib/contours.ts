// Deterministic contour rings: each ring is a closed smooth curve whose radius wobbles with a few seeded sine terms.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function contourPaths(o: { width: number; height: number; rings: number; seed: number }): string[] {
  const r = rng(o.seed);
  const cx = o.width * (0.35 + r() * 0.3), cy = o.height * (0.35 + r() * 0.3);
  const terms = Array.from({ length: 4 }, (_, k) => ({ f: k + 2, a: 0.05 + r() * 0.09, p: r() * Math.PI * 2 }));
  const maxR = Math.hypot(o.width, o.height) * 0.62;
  const out: string[] = [];
  for (let i = 1; i <= o.rings; i++) {
    const base = (maxR * i) / o.rings, drift = i * 0.17;
    const pts: [number, number][] = [];
    const N = 72;
    for (let j = 0; j < N; j++) {
      const t = (j / N) * Math.PI * 2;
      const w = terms.reduce((acc, q) => acc + q.a * Math.sin(q.f * t + q.p + drift), 0);
      const rr = base * (1 + w);
      pts.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr * 0.78]);
    }
    // Catmull-Rom → cubic Bézier, closed
    let d = `M${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)}`;
    for (let j = 0; j < N; j++) {
      const p0 = pts[(j - 1 + N) % N]!, p1 = pts[j]!, p2 = pts[(j + 1) % N]!, p3 = pts[(j + 2) % N]!;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0]!.toFixed(1)} ${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)} ${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    out.push(d + 'Z');
  }
  return out;
}
