// The museum stop. Landscape mode: every scene is a pure function of the journey's x (so scrolling back rewinds it):
// the train rides with you and parks in the hall, the doors swing open, then the exhibit holds still while a gust
// blows the cobwebs off, the cover opens and the pages turn. Each spread's figures print once, when first opened.
// Phones: the pages are stacked; each prints as it enters. Reduced motion: nothing moves; the HTML is the final state.
import { gsap, countUp, horizontal, onFirstView, onJourneyX, reducedMotion } from '../../lib/motion';
import { M, PHASE, TRAIN_RIDE } from './layout';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const norm = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

/** Hide a page's figures, and return a function that prints them in (once). */
function preparePage(page: HTMLElement): () => void {
  const q = <T extends Element = HTMLElement>(sel: string) => [...page.querySelectorAll<T>(sel)];
  const parts = q('[data-r-blk]');
  const counts = q('[data-count]');
  const heat = q('[data-r-heat] i:not(.pad)');
  const dots = q('[data-r-rhythm] i');
  const bars = q('[data-r-bar]');
  const laneLines = q('[data-r-lane] b');
  const laneDots = q('[data-r-lane] i');
  const draw = q<SVGPathElement>('[data-r-draw]');
  const stamps = q('[data-r-stamp]');
  gsap.set(parts, { y: 14, opacity: 0 });
  gsap.set([...heat, ...dots, ...laneDots], { scale: 0 });
  gsap.set(bars, { scaleX: 0 });
  gsap.set(laneLines, { scaleX: 0, transformOrigin: '0 50%' });
  gsap.set(draw, { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(stamps, { scale: 2.2, opacity: 0, rotation: '+=10' });
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to(parts, { y: 0, opacity: 1, duration: 0.5, stagger: 0.07 }, 0);
    counts.forEach((el, i) => countUp(tl, el, 0.1 + i * 0.1, 1.2));
    tl.to(draw, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.3);
    // the calendar prints week by week (cells are in column order), the rhythm grid row by row
    tl.to(heat, { scale: 1, duration: 0.18, stagger: { each: 0.0035 }, ease: 'back.out(2)' }, 0.15);
    tl.to(dots, { scale: 1, duration: 0.3, stagger: { each: 0.004 }, ease: 'back.out(2)' }, 0.15);
    tl.to(bars, { scaleX: 1, duration: 0.9, stagger: 0.12, ease: 'power2.out' }, 0.2);
    tl.to(laneLines, { scaleX: 1, duration: 0.7, stagger: 0.1, ease: 'power2.inOut' }, 0.2);
    tl.to(laneDots, { scale: 1, duration: 0.35, stagger: 0.03, ease: 'back.out(2.2)' }, 0.45);
    tl.to(stamps, { scale: 1, opacity: 1, rotation: '-=10', duration: 0.3, stagger: 0.25, ease: 'power4.in' }, 0.15);
  };
}

export function initMuseum(): void {
  const root = document.querySelector<HTMLElement>('[data-museum]');
  if (!root) return;
  // narrow screens: the year calendar scrolls sideways; start at the recent end
  for (const sc of root.querySelectorAll<HTMLElement>('.heat-scroll')) sc.scrollLeft = sc.scrollWidth;
  if (reducedMotion()) return;
  const faces = [...root.querySelectorAll<HTMLElement>('[data-spread]')];

  if (!horizontal()) {
    for (const f of faces) {
      const page = f.querySelector<HTMLElement>('[data-page]');
      if (page) onFirstView(f, 0.85, preparePage(page));
    }
    return;
  }

  // ---- printing per spread, fired once when a spread first lies open ----
  const spreads = new Map<number, (() => void)[]>();
  for (const f of faces) {
    const page = f.querySelector<HTMLElement>('[data-page]');
    if (!page) continue;
    const n = Number(f.dataset.spread);
    spreads.set(n, [...(spreads.get(n) ?? []), preparePage(page)]);
  }
  const printed = new Set<number>();
  const print = (n: number) => {
    if (printed.has(n)) return;
    printed.add(n);
    spreads.get(n)?.forEach((fn) => fn());
  };

  // ---- the train ----
  const train = root.querySelector<HTMLElement>('[data-train]')!;
  const setTrain = gsap.quickSetter(train, 'x', 'px');
  const wheels = [...train.querySelectorAll<SVGElement>('[data-wheel]')].map((w) => ({
    r: Number(w.dataset.wheel),
    set: gsap.quickSetter(w, 'rotation', 'deg'),
  }));
  const puffs = [...train.querySelectorAll<HTMLElement>('[data-smoke] i')];
  gsap.set(puffs, { opacity: 0 });

  // ---- the doors ----
  const doorL = root.querySelector<HTMLElement>('[data-door="l"]')!;
  const doorR = root.querySelector<HTMLElement>('[data-door="r"]')!;
  const setDoorL = gsap.quickSetter(doorL, 'rotationY', 'deg');
  const setDoorR = gsap.quickSetter(doorR, 'rotationY', 'deg');

  // ---- the exhibit and the book ----
  const exhibit = root.querySelector<HTMLElement>('[data-exhibit]')!;
  const setExhibit = gsap.quickSetter(exhibit, 'x', 'px');
  const book = root.querySelector<HTMLElement>('[data-book]')!;
  const leaves = [0, 1, 2, 3].map((i) => root.querySelector<HTMLElement>(`[data-leaf="${i}"]`)!);
  const webs = [...root.querySelectorAll<SVGElement>('[data-web]')];
  const specks = [...root.querySelectorAll<HTMLElement>('[data-speck]')];
  const gusts = [...root.querySelectorAll<HTMLElement>('[data-gust]')];
  const dust = root.querySelector<HTMLElement>('[data-dust]')!;
  const half = M.book.pageW / 2;

  gsap.set(book, { rotationX: 9, x: -half, transformOrigin: '50% 100%' });
  leaves.forEach((l, i) => gsap.set(l, { rotationY: 0, z: (4 - i) * 1.5 }));

  // one scrubbed timeline for the whole ride, 0 → 1
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const [d0, d1] = PHASE.dust;
  const dd = d1 - d0;
  gusts.forEach((g, i) => {
    const t = d0 + (i / gusts.length) * dd * 0.5;
    tl.fromTo(g, { x: 0 }, { x: 2400, duration: dd * 0.45, ease: 'power1.in' }, t)
      .to(g, { opacity: 1, duration: dd * 0.08 }, t)
      .to(g, { opacity: 0, duration: dd * 0.1 }, t + dd * 0.35);
  });
  tl.to(book, { rotationZ: 0.8, duration: dd * 0.06, repeat: 5, yoyo: true, ease: 'sine.inOut' }, d0 + dd * 0.15);
  webs.forEach((w, i) => {
    tl.to(w, { x: 700 + i * 160, y: -240 + (i % 3) * 90, rotation: 30 + i * 15, scale: 0.4, opacity: 0, duration: dd * 0.55, ease: 'power2.in' }, d0 + dd * (0.12 + i * 0.07));
  });
  specks.forEach((sp, i) => {
    const t = d0 + dd * (0.2 + (i % 10) * 0.03);
    tl.to(sp, { opacity: 1, duration: dd * 0.05 }, t)
      .to(sp, { x: Number(sp.dataset.dx), y: Number(sp.dataset.dy), rotation: Number(sp.dataset.r), duration: dd * 0.5, ease: 'power2.in' }, t)
      .to(sp, { opacity: 0, duration: dd * 0.15 }, t + dd * 0.35);
  });
  tl.to(dust, { opacity: 0, x: 160, duration: dd * 0.5, ease: 'power2.in' }, d0 + dd * 0.3);

  const turn = (leaf: HTMLElement, i: number, t0: number, t1: number) => {
    const d = t1 - t0;
    tl.to(leaf, { rotationY: -180, duration: d, ease: 'power2.inOut' }, t0)
      .to(leaf, { z: 90, duration: d / 2, ease: 'sine.out' }, t0)
      .to(leaf, { z: (i + 1) * 1.5, duration: d / 2, ease: 'sine.in' }, t0 + d / 2);
  };
  const [c0, c1] = PHASE.cover;
  tl.to(book, { x: 0, rotationX: 4, duration: c1 - c0, ease: 'power2.inOut' }, c0);
  turn(leaves[0]!, 0, c0, c1);
  PHASE.turns.forEach(([a, b], k) => turn(leaves[k + 1]!, k + 1, a, b));
  tl.set({}, {}, 1);

  const prints: [number, number][] = [
    [c1 - 0.02, 1],
    ...PHASE.turns.map(([, b], k): [number, number] => [b - 0.02, k + 2]),
  ];

  let sectionLeft = 0;
  const measureSection = () => {
    sectionLeft = root.offsetLeft;
  };
  measureSection();
  window.addEventListener('resize', measureSection);

  let lastP = -1;
  const update = (x: number, vwd: number) => {
    // train: waits, then rides with its left edge at screenAt of the viewport, then parks in the hall
    const tStart = sectionLeft + M.train.home - M.train.screenAt * vwd;
    const off = clamp(x - tStart, 0, TRAIN_RIDE);
    setTrain(off);
    for (const w of wheels) w.set((off / w.r) * (180 / Math.PI));
    const moving = off > 0 && off < TRAIN_RIDE;
    puffs.forEach((p, i) => {
      const ph = (off / 220 + i / puffs.length) % 1;
      gsap.set(p, { x: -ph * 200, y: -ph * 150, scale: 0.4 + ph * 1.8, opacity: moving ? (1 - ph) * 0.95 : 0 });
    });

    // doors: open as the facade comes in from the right
    const fx = sectionLeft + M.facade.x - x; // facade's screen x
    const d = norm(vwd - fx, 0, vwd * 0.45);
    setDoorL(d * 105);
    setDoorR(-d * 105);

    // exhibit: holds still (spread centred) for bookRide px of scroll
    const rideStart = sectionLeft + M.book.home - (vwd - M.book.pageW * 2) / 2;
    const p = clamp((x - rideStart) / M.bookRide);
    setExhibit(p * M.bookRide);
    if (p !== lastP) {
      tl.progress(p);
      lastP = p;
      for (const [at, n] of prints) if (p >= at) print(n);
    }
  };
  onJourneyX(update);
  update(0, window.innerWidth / (Number(document.documentElement.style.getPropertyValue('--u')) || 1));
}
