// Hero camera. Desktop: the hero pins and the scroll flies the camera around the set (orbit, crane up, dolly in)
// while the 3D wordmark turns with it. Intro: the camera swoops in, monoliths rise out of the floor and count up,
// the figure waves. Mobile: a gentle orbit only. Reduced motion: fit the set, nothing moves.
import { gsap, ScrollTrigger, reducedMotion, startSmoothScroll } from '../../lib/motion';

const SET_W = 1600;
const SET_H = 1000;
const FIG_X = 1130;

function fit(set: HTMLElement, hero: HTMLElement): void {
  const vw = hero.clientWidth;
  if (vw < 900) {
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

function countUp(tl: gsap.core.Timeline, els: HTMLElement[], at: number): void {
  els.forEach((el, i) => {
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    el.textContent = '0';
    tl.to(o, { v: end, duration: 1.3, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-GB')) }, at + i * 0.12);
  });
}

export function initHero(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const set = hero?.querySelector<HTMLElement>('[data-set]');
  const world = hero?.querySelector<HTMLElement>('[data-world]');
  const rig = hero?.querySelector<HTMLElement>('[data-rig]');
  const name = hero?.querySelector<HTMLElement>('.name');
  if (!hero || !set || !world || !rig || !name) return;

  const refit = () => fit(set, hero);
  refit();
  new ResizeObserver(refit).observe(hero);
  if (reducedMotion()) return;
  startSmoothScroll();

  const part = (n: string) => rig.querySelector<HTMLElement>(`[data-part="${n}"]`)!;
  const monos = [...hero.querySelectorAll<HTMLElement>('[data-mono]')];
  const figure = hero.querySelector<HTMLElement>('[data-figure]')!;
  const desktop = window.matchMedia('(min-width: 901px)').matches;

  // ---- intro: camera swoops in from the left and below, monoliths rise, figure turns and waves ----
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
  intro
    .from(world, { rotationY: -52, rotationX: 14, z: -420, duration: 2.2, ease: 'power4.out' }, 0)
    .from(name, { rotationY: 70, rotationX: 18, duration: 1.8, ease: 'power4.out' }, 0.05)
    .from(hero.querySelectorAll('.copy > :not(.name-wrap)'), { y: 18, opacity: 0, duration: 0.6, stagger: 0.06 }, 0.3)
    .from(figure, { rotationY: -120, duration: 1.8, ease: 'power3.inOut' }, 0.2)
    // wave
    .to(part('armL'), { rotationZ: -150, duration: 0.35 }, 1.6)
    .to(part('armL'), { rotationZ: -125, duration: 0.17, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 1.95)
    .to(part('armL'), { rotationZ: 0, duration: 0.4, ease: 'power2.inOut' }, 2.65);
  if (desktop) {
    intro.from(monos, { y: 360, rotationX: -25, duration: 1.3, stagger: 0.1, ease: 'back.out(1.2)' }, 0.5);
    countUp(intro, monos.map((m) => m.querySelector<HTMLElement>('[data-count]')!), 0.9);
  } else {
    countUp(intro, [...hero.querySelectorAll<HTMLElement>('.spec [data-count]')], 0.6);
  }

  // ---- idle: breathing, head looks around (paused off screen) ----
  const idle = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  idle
    .to(rig, { y: -5, duration: 1.1 }, 0)
    .fromTo(part('head'), { rotationY: -14 }, { rotationY: 12, duration: 2.2 }, 0)
    .fromTo(part('armR'), { rotationZ: 4 }, { rotationZ: -3, duration: 1.1 }, 0);
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? idle.play() : idle.pause()) });

  if (desktop) {
    // ---- the flight: pinned, scrubbed ----
    const fly = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: hero, start: 'top top', end: '+=140%', pin: true, scrub: 0.8, anticipatePin: 1 },
    });
    fly
      .to(world, { rotationY: 46, rotationX: 16, z: 260, x: -120, duration: 1 }, 0)
      .to(name, { rotationY: -28, rotationX: 10, z: 120, duration: 1 }, 0)
      .to(monos, { rotationY: '-=22', duration: 1, stagger: 0.04 }, 0)
      .to(figure, { rotationY: -70, duration: 1 }, 0)
      .to(hero.querySelectorAll('.lede, .stamp, .foot, .meta'), { opacity: 0, y: -20, duration: 0.35 }, 0.55);

    // pointer parallax on the stage (≤ 3°)
    const stage = hero.querySelector<HTMLElement>('.stage')!;
    gsap.set(stage, { transformPerspective: 2400, transformStyle: 'preserve-3d' });
    const rx = gsap.quickTo(stage, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(stage, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 4);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 3);
    });
    hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
  } else {
    gsap.to(world, { rotationY: 24, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } });
  }
}
