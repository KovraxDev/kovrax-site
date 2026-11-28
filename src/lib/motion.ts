// One motion system for the whole page: GSAP + ScrollTrigger, Lenis as the only smooth-scroll engine.
// Reduced motion: no Lenis, no scrub; callers render final states at once.
// In landscape (horizontal) mode the journey registers its scrubbed tween as the container animation, so
// "first view" triggers inside the moving track fire on horizontal position instead of vertical.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const horizontal = (): boolean => document.documentElement.classList.contains('h-mode');

let lenis: Lenis | null = null;
let container: gsap.core.Animation | null = null;

export function setContainerAnimation(a: gsap.core.Animation): void {
  container = a;
}

/** ScrollTrigger vars for "this element has come into view", in either layout. */
export function viewTrigger(el: Element, at = 0.8): ScrollTrigger.Vars {
  return container
    ? { trigger: el, containerAnimation: container, start: `left ${Math.round(at * 100)}%` }
    : { trigger: el, start: `top ${Math.round(at * 100)}%` };
}

/** Run `fn` once, the first time `el` comes into view, including when the page loads already past it. */
export function onFirstView(el: Element, at: number, fn: () => void): void {
  let done = false;
  const fire = () => { if (!done) { done = true; fn(); } };
  ScrollTrigger.create({
    ...viewTrigger(el, at),
    onEnter: fire,
    onUpdate: (self) => { if (self.progress > 0) fire(); },
    onRefresh: (self) => { if (self.progress > 0) fire(); },
  });
}

/** Start Lenis once per page (desktop pointer, motion allowed) and drive ScrollTrigger from it. */
export function startSmoothScroll(): void {
  if (lenis || reducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

export { gsap, ScrollTrigger };
