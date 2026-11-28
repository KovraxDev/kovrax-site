// Physical panels: every [data-slab] gets a real bottom and right edge (thickness), flies in from depth the first
// time it enters, then tilts towards the pointer (≤ 5°). Reduced motion: edges only, no fly-in, no tilt.
import { gsap, ScrollTrigger, reducedMotion } from './motion';

const DEPTH = 16; // px of panel thickness

function addEdges(el: HTMLElement): void {
  if (el.querySelector(':scope > .slab-edge')) return;
  for (const side of ['b', 'r'] as const) {
    const e = document.createElement('span');
    e.className = `slab-edge slab-edge-${side}`;
    e.setAttribute('aria-hidden', 'true');
    e.style.setProperty('--d', `${DEPTH}px`);
    el.append(e);
  }
}

export function initSlabs(root: ParentNode = document): void {
  const slabs = [...root.querySelectorAll<HTMLElement>('[data-slab]')];
  slabs.forEach(addEdges);
  if (reducedMotion()) return;
  const fine = window.matchMedia('(pointer: fine)').matches;

  slabs.forEach((el, i) => {
    gsap.set(el, { transformPerspective: 1600, transformOrigin: '50% 100%' });
    let ready = false;
    gsap.set(el, { rotationX: 34, y: 140, z: -320, opacity: 0 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () =>
        gsap.to(el, {
          rotationX: 0, y: 0, z: 0, opacity: 1, duration: 1.1, delay: (i % 3) * 0.08, ease: 'power4.out',
          onComplete: () => { ready = true; },
        }),
    });
    if (!fine) return;
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      if (!ready) return;
      const b = el.getBoundingClientRect();
      const dx = (e.clientX - b.left) / b.width - 0.5;
      const dy = (e.clientY - b.top) / b.height - 0.5;
      // smaller tilt on big panels so text stays readable
      const k = Math.min(1, 520 / Math.max(b.width, b.height));
      ry(dx * 9 * k);
      rx(-dy * 7 * k);
    });
    el.addEventListener('pointerleave', () => { if (ready) { rx(0); ry(0); } });
  });
}
