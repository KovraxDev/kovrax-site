// The spec sheet comes to life: crop marks and the tick rule draw in, then each block prints as it enters view
// (numbers count up, the calendar prints cell by cell, bars and lanes run out, the speed stories stamp in).
// Reduced motion: nothing is hidden or moved; the HTML already holds the final state.
import { gsap, countUp, onFirstView, reducedMotion } from '../../lib/motion';

export function initReveal(): void {
  const root = document.querySelector<HTMLElement>('[data-reveal]');
  if (!root || reducedMotion()) return;
  const q = <T extends Element = HTMLElement>(sel: string, el: ParentNode = root) => [...el.querySelectorAll<T>(sel)];
  const sheet = root.querySelector<HTMLElement>('.sheet')!;

  // ---- the sheet: marks and rule ----
  const marks = q('.crop i');
  const regs = q('.reg');
  const head = q('[data-r-head] > *');
  const rule = root.querySelector('[data-r-rule]');
  gsap.set(marks, { scale: 0 });
  gsap.set(regs, { rotation: -90, opacity: 0 });
  gsap.set(head, { y: 14, opacity: 0 });
  gsap.set(rule, { scaleX: 0, transformOrigin: '0 50%' });
  onFirstView(sheet, 0.9, () => {
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to(marks, { scale: 1, duration: 0.5, stagger: 0.06 }, 0)
      .to(regs, { rotation: 0, opacity: 1, duration: 0.7 }, 0.1)
      .to(head, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 }, 0.15)
      .to(rule, { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, 0.3);
  });

  // ---- each block prints when it enters ----
  for (const blk of q('.blk')) {
    const parts = q(':scope > [data-r-blk], :scope > * > [data-r-blk]', blk);
    const counts = q('[data-count]', blk);
    const heat = q('[data-r-heat] i:not(.pad)', blk);
    const dots = q('[data-r-rhythm] i', blk);
    const bars = q('[data-r-bar]', blk);
    const laneLines = q('[data-r-lane] b', blk);
    const laneDots = q('[data-r-lane] i', blk);
    const draw = q<SVGPathElement>('[data-r-draw]', blk);
    const stamps = q('[data-r-stamp]', blk);

    gsap.set(parts, { y: 18, opacity: 0 });
    gsap.set(heat, { scale: 0 });
    gsap.set(dots, { scale: 0 });
    gsap.set(bars, { scaleX: 0 });
    gsap.set(laneLines, { scaleX: 0, transformOrigin: '0 50%' });
    gsap.set(laneDots, { scale: 0 });
    gsap.set(draw, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set(stamps, { scale: 1.9, opacity: 0, rotation: '+=8' });

    onFirstView(blk, 0.88, () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.to(parts, { y: 0, opacity: 1, duration: 0.55, stagger: 0.07 }, 0);
      counts.forEach((el, i) => countUp(tl, el, 0.15 + i * 0.1, 1.2));
      tl.to(draw, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.3);
      // the calendar prints week by week (cells are in column order), the rhythm grid row by row
      tl.to(heat, { scale: 1, duration: 0.18, stagger: { each: 0.0035 }, ease: 'back.out(2)' }, 0.25);
      tl.to(dots, { scale: 1, duration: 0.3, stagger: { each: 0.004 }, ease: 'back.out(2)' }, 0.9);
      tl.to(bars, { scaleX: 1, duration: 0.9, stagger: 0.12, ease: 'power2.out' }, 0.25);
      tl.to(laneLines, { scaleX: 1, duration: 0.7, stagger: 0.1, ease: 'power2.inOut' }, 0.7);
      tl.to(laneDots, { scale: 1, duration: 0.35, stagger: 0.03, ease: 'back.out(2.2)' }, 0.9);
      tl.to(stamps, { scale: 1, opacity: 1, rotation: '-=8', duration: 0.32, stagger: 0.22, ease: 'power4.in' }, 0.2);
    });
  }
}
