// The journey camera. Landscape mode: pin the page and slide the world and the content track sideways together
// (the ridges parallax by real perspective), register that tween so in-track "first view" triggers work, keep a HUD.
// Intro: the camera cranes down from above, monoliths rise and count, the figure turns and waves.
// Vertical mode: the landscape is a still banner behind the hero (gentle intro only, none with reduced motion).
import { gsap, ScrollTrigger, reducedMotion, horizontal, setContainerAnimation, startSmoothScroll } from '../../lib/motion';

const DESIGN_H = 900;

function measure(): { u: number; vwd: number } {
  const u = Math.min(1.3, Math.max(0.6, window.innerHeight / DESIGN_H));
  return { u, vwd: window.innerWidth / u };
}

function countUp(tl: gsap.core.Timeline, els: HTMLElement[], at: number): void {
  els.forEach((el, i) => {
    const end = Number(el.dataset.count);
    const o = { v: 0 };
    el.textContent = '0';
    tl.to(o, { v: end, duration: 1.3, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-GB')) }, at + i * 0.12);
  });
}

export function initJourney(): void {
  const journey = document.querySelector<HTMLElement>('[data-journey]');
  const track = journey?.querySelector<HTMLElement>('[data-track]');
  const world = journey?.querySelector<HTMLElement>('[data-world]');
  const stage = journey?.querySelector<HTMLElement>('[data-stage]');
  const spot = journey?.querySelector<HTMLElement>('[data-hero-spot]');
  if (!journey || !track || !world || !stage || !spot) return;
  const root = document.documentElement;
  const H = horizontal();

  // ---- layout ----
  const layout = () => {
    if (H) {
      const { u, vwd } = measure();
      root.style.setProperty('--u', String(u));
      root.style.setProperty('--vwd', `${vwd}px`);
      spot.style.left = `${vwd * 0.72}px`;
      // survey post 01 stands by its exhibit; 02–04 along the "next stops" column
      const at = (el: HTMLElement | null) => (el ? el.offsetLeft : 0);
      const stride = track.querySelector<HTMLElement>('[data-col="01"]');
      const end = track.querySelector<HTMLElement>('.c-end');
      const posts = [...world.querySelectorAll<HTMLElement>('[data-post]')];
      posts.forEach((p, i) => {
        p.style.left = i === 0 ? `${at(stride) - 30}px` : `${at(end) + 120 + (i - 1) * 170}px`;
      });
    } else {
      const sh = stage.clientHeight;
      const us = sh / 760;
      world.style.transformOrigin = '0 0';
      world.style.transform = `scale(${us})`;
      spot.style.left = `${window.innerWidth / 2 / us}px`;
    }
  };
  layout();
  window.addEventListener('resize', () => { layout(); ScrollTrigger.refresh(); });

  const rig = world.querySelector<HTMLElement>('[data-rig]')!;
  const figure = world.querySelector<HTMLElement>('[data-figure]')!;
  const part = (n: string) => rig.querySelector<HTMLElement>(`[data-part="${n}"]`)!;
  if (reducedMotion()) return;
  startSmoothScroll();

  // ---- intro: crane down from above, figure turns and waves ----
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const po = { y: -40 };
  intro
    .to(po, { y: 30, duration: 2.4, ease: 'power4.out', onUpdate: () => (stage.style.perspectiveOrigin = `50% ${po.y}%`) }, 0)
    .from(world.querySelectorAll('.ridge'), { y: 160, duration: 2.2, stagger: 0.08, ease: 'power4.out' }, 0)
    .from(figure, { rotationY: -150, duration: 1.8, ease: 'power3.inOut' }, 0.2)
    .from(journey.querySelector('.col-hero .name'), { rotationY: 70, rotationX: 18, duration: 1.8, ease: 'power4.out' }, 0.05)
    .from(journey.querySelectorAll('.col-hero > :not(.name-wrap)'), { y: 16, opacity: 0, duration: 0.6, stagger: 0.06 }, 0.3)
    .to(part('armL'), { rotationZ: -150, duration: 0.35 }, 1.7)
    .to(part('armL'), { rotationZ: -125, duration: 0.17, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 2.05)
    .to(part('armL'), { rotationZ: 0, duration: 0.4, ease: 'power2.inOut' }, 2.75);
  if (H) {
    const monos = [...world.querySelectorAll<HTMLElement>('[data-mono]')];
    intro.from(monos, { y: 320, rotationX: -25, duration: 1.3, stagger: 0.1, ease: 'back.out(1.2)' }, 0.6);
    countUp(intro, monos.map((m) => m.querySelector<HTMLElement>('[data-count]')!), 1.0);
    intro.from(world.querySelectorAll('[data-post]'), { y: 260, duration: 1, stagger: 0.1 }, 0.8);
  } else {
    countUp(intro, [...journey.querySelectorAll<HTMLElement>('[data-spec] [data-count]')], 0.6);
  }

  // ---- idle (paused while the hero spot is far off screen) ----
  const idle = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  idle
    .to(rig, { y: -4, duration: 1.1 }, 0)
    .fromTo(part('head'), { rotationY: -14 }, { rotationY: 12, duration: 2.2 }, 0)
    .fromTo(part('armR'), { rotationZ: 4 }, { rotationZ: -3, duration: 1.1 }, 0);

  if (!H) return;

  // ---- the sideways journey ----
  const distance = () => track.scrollWidth - measure().vwd;
  const hudLabel = journey.querySelector<HTMLElement>('[data-hud-label]')!;
  const hudFill = journey.querySelector<HTMLElement>('[data-hud-fill]')!;
  const stops = [
    { at: 0, label: '00 · kovrax' },
    { at: () => track.querySelector<HTMLElement>('[data-col="01"]')!.offsetLeft, label: '01 · Stride' },
    { at: () => track.querySelector<HTMLElement>('.c-end')!.offsetLeft, label: 'Next stops' },
  ];
  const tween = gsap.to([track, world], {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: journey,
      pin: true,
      scrub: 1,
      start: 'top top',
      end: () => `+=${distance() * measure().u}`,
      invalidateOnRefresh: true,
      onUpdate: (st) => {
        hudFill.style.width = `${st.progress * 100}%`;
        const x = st.progress * distance() + measure().vwd * 0.5;
        let label = stops[0]!.label;
        for (const s of stops) if (x >= (typeof s.at === 'function' ? s.at() : s.at)) label = s.label;
        if (hudLabel.textContent !== label) hudLabel.textContent = label;
        if (st.progress > 0.35) idle.pause(); else idle.play();
      },
    },
  });
  setContainerAnimation(tween);

  // the figure turns to watch you leave; the camera tilts a touch as it travels
  gsap.to(figure, { rotationY: 40, ease: 'none', scrollTrigger: { trigger: journey, start: 'top top', end: () => `+=${measure().vwd * measure().u * 0.8}`, scrub: 1 } });
  gsap.to(po, {
    y: 22,
    ease: 'none',
    onUpdate: () => (stage.style.perspectiveOrigin = `50% ${po.y}%`),
    scrollTrigger: { trigger: journey, start: 'top top', end: () => `+=${distance() * measure().u}`, scrub: 1 },
  });
}
