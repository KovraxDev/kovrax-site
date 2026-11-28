// One motion system for the whole page: GSAP + ScrollTrigger, Lenis as the only smooth-scroll engine.
// Reduced motion: no Lenis, no scrub; callers render final states at once.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis: Lenis | null = null;

/** Start Lenis once per page (desktop pointer, motion allowed) and drive ScrollTrigger from it. */
export function startSmoothScroll(): void {
  if (lenis || reducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // re-measure after fonts settle so pinned/scrubbed sections line up
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

export { gsap, ScrollTrigger };
