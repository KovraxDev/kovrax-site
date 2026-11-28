// Hero camera: fit the 1600×1000 set to the viewport, orbit on scroll, small pointer parallax, idle figure,
// count-up stats. Reduced motion: fit only; everything else stays at its final, static state.
import { gsap, ScrollTrigger, reducedMotion, startSmoothScroll } from '../../lib/motion';

const SET_W = 1600;
const SET_H = 1000;
const FIG_X = 1130;

function fit(set: HTMLElement, hero: HTMLElement): void {
  const vw = hero.clientWidth;
  const mobile = vw < 900;
  if (mobile) {
    const stageH = hero.querySelector<HTMLElement>('.stage')!.clientHeight;
    const k = Math.min(vw / 820, stageH / (SET_H * 0.86));
    set.style.setProperty('--k', String(k));
    set.style.setProperty('--sx', `${vw / 2 - FIG_X * k}px`);
  } else {
    const k = Math.max(vw / SET_W, hero.clientHeight / SET_H);
    set.style.setProperty('--k', String(k));
    set.style.setProperty('--sx', `${vw - SET_W * k}px`);
  }
}

export function initHero(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const set = hero?.querySelector<HTMLElement>('[data-set]');
  const world = hero?.querySelector<HTMLElement>('[data-world]');
  const rig = hero?.querySelector<HTMLElement>('[data-rig]');
  if (!hero || !set || !world || !rig) return;

  const refit = () => fit(set, hero);
  refit();
  new ResizeObserver(refit).observe(hero);

  if (reducedMotion()) return;
  startSmoothScroll();

  const part = (n: string) => rig.querySelector<HTMLElement>(`[data-part="${n}"]`)!;

  // camera orbit + dolly, scrubbed by the hero scrolling away
  gsap.set(world, { rotationX: -3, rotationY: -12, z: 0 });
  gsap.to(world, {
    rotationY: 18,
    rotationX: 4,
    z: 240,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 },
  });

  // pointer parallax on the stage (additive, ≤ 3°), fine pointers only
  if (window.matchMedia('(pointer: fine)').matches) {
    const stage = hero.querySelector<HTMLElement>('.stage')!;
    const rx = gsap.quickTo(stage, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(stage, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    gsap.set(stage, { transformPerspective: 2400, transformStyle: 'preserve-3d' });
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 3);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 2);
    });
    hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  // idle: breathing, head looks around, arm sway. Paused while the hero is off screen.
  const idle = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  idle
    .to(rig, { y: -5, duration: 1.1 }, 0)
    .fromTo(part('head'), { rotationY: -14 }, { rotationY: 12, duration: 2.2 }, 0)
    .fromTo(part('armR'), { rotationZ: 4 }, { rotationZ: -3, duration: 1.1 }, 0)
    .fromTo(part('armL'), { rotationZ: -4 }, { rotationZ: 3, duration: 1.1 }, 0);
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? idle.play() : idle.pause()) });

  // intro: set rises, copy settles, numbers count up once
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from(world, { y: 60, rotationY: -26, duration: 1.4 }, 0)
    // the name is the LCP element: it moves but never starts invisible
    .from(hero.querySelector('.name'), { y: 24, duration: 0.9 }, 0)
    .from(hero.querySelectorAll('.copy > :not(.name)'), { y: 18, opacity: 0, duration: 0.6, stagger: 0.06 }, 0.1);
  hero.querySelectorAll<HTMLElement>('[data-count]').forEach((el, i) => {
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    el.textContent = '0';
    tl.to(o, {
      v: end,
      duration: 1.2,
      ease: 'power2.out',
      onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-GB')),
    }, 0.5 + i * 0.12);
  });
}
