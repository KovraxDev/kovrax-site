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

// Pending first-view callbacks, also checked by position: a trigger inside the horizontal container can miss its
// moment when the page loads already scrolled past it (the scrubbed container is still catching up at refresh).
const pending = new Set<{ el: Element; at: number; fire: () => void }>();

/** Fire every pending first-view whose leading edge has crossed its line. Cheap: rect reads, no layout writes. */
export function checkFirstViews(): void {
  if (!pending.size) return;
  const h = horizontal();
  for (const p of pending) {
    const r = p.el.getBoundingClientRect();
    if (h ? r.left < window.innerWidth * p.at : r.top < window.innerHeight * p.at) p.fire();
  }
}

/** Run `fn` once, the first time `el` comes into view, including when the page loads already past it. */
export function onFirstView(el: Element, at: number, fn: () => void): void {
  let done = false;
  const entry = { el, at, fire: () => { if (!done) { done = true; pending.delete(entry); fn(); } } };
  const fire = entry.fire;
  pending.add(entry);
  ScrollTrigger.create({
    ...viewTrigger(el, at),
    onEnter: fire,
    onUpdate: (self) => { if (self.progress > 0) fire(); },
    onRefresh: (self) => { if (self.progress > 0) fire(); },
  });
}

if (typeof window !== 'undefined') {
  ScrollTrigger.addEventListener('refresh', () => requestAnimationFrame(checkFirstViews));
  window.addEventListener('load', () => setTimeout(checkFirstViews, 1200));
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

// The journey's camera position (design px along the track) for scenes that are pure functions of it.
type XListener = (x: number, vwd: number) => void;
const xListeners: XListener[] = [];
export function onJourneyX(fn: XListener): void {
  xListeners.push(fn);
}
export function emitJourneyX(x: number, vwd: number): void {
  for (const f of xListeners) f(x, vwd);
}

/** Count `el` up from 0 to its data-count on `tl` at `at` (en-GB grouping, optional data-prefix). */
export function countUp(tl: gsap.core.Timeline, el: HTMLElement, at: number, duration = 1.3): void {
  const end = Number(el.dataset.count);
  const pre = el.dataset.prefix ?? '';
  const o = { v: 0 };
  const put = () => (el.textContent = pre + Math.round(o.v).toLocaleString('en-GB'));
  tl.add(() => put(), 0);
  tl.to(o, { v: end, duration, ease: 'power2.out', onUpdate: put }, at);
}

export { gsap, ScrollTrigger };
