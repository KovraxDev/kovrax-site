// The journey camera. Landscape mode: pin the page and slide the world and the content track sideways together
// (the ridges parallax by real perspective), register that tween so in-track "first view" triggers work, keep a HUD.
// Intro: ridges and monoliths rise, the figure turns and waves. Nothing animates perspective (it forces re-rasterising).
// Vertical mode: the landscape is a still banner behind the hero (gentle intro only, none with reduced motion).
import { gsap, ScrollTrigger, checkFirstViews, countUp, emitJourneyX, reducedMotion, horizontal, setContainerAnimation, startSmoothScroll } from '../../lib/motion';

const DESIGN_H = 900;

function measure(): { u: number; vwd: number } {
  const u = Math.min(1.3, Math.max(0.6, window.innerHeight / DESIGN_H));
  return { u, vwd: window.innerWidth / u };
}

/** An element's left edge in the coordinates of an ancestor (sums offsetLeft up the chain). */
function offsetIn(el: HTMLElement, ancestor: HTMLElement): number {
  let x = 0;
  for (let e: HTMLElement | null = el; e && e !== ancestor; e = e.offsetParent as HTMLElement | null) x += e.offsetLeft;
  return x;
}

function countAll(tl: gsap.core.Timeline, els: HTMLElement[], at: number): void {
  els.forEach((el, i) => countUp(tl, el, at + i * 0.12));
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
  let freeze = { from: 0, len: 0 };
  const skipped = (x: number) => Math.min(Math.max(x - freeze.from, 0), freeze.len);
  const worldX = (x: number) => x - skipped(x);
  const layout = () => {
    if (H) {
      const { u, vwd } = measure();
      root.style.setProperty('--u', String(u));
      root.style.setProperty('--vwd', `${vwd}px`);
      spot.style.left = `${vwd * 0.72}px`;
      // the world stands still while an opaque interior (the museum hall) fills the screen, so the landscape
      // doesn't need to be as long as the track: freeze = [from, from + len] in track x
      const fz = track.querySelector<HTMLElement>('[data-world-freeze]');
      freeze = fz ? { from: offsetIn(fz, track), len: Math.max(0, fz.offsetWidth - vwd) } : { from: 0, len: 0 };
      // survey post 01 stands by its exhibit; 02–04 along the "next stops" column (in world x)
      const at = (el: HTMLElement | null) => (el ? worldX(el.offsetLeft) : 0);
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
  intro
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
    countAll(intro, monos.map((m) => m.querySelector<HTMLElement>('[data-count]')!), 1.0);
    intro.from(world.querySelectorAll('[data-post]'), { y: 260, duration: 1, stagger: 0.1 }, 0.8);
  } else {
    countAll(intro, [...journey.querySelectorAll<HTMLElement>('[data-spec] [data-count]')], 0.6);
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
    { at: () => track.querySelector<HTMLElement>('[data-col="museum"]')!.offsetLeft, label: '02 · All aboard' },
    { at: () => freeze.from, label: '02 · The museum' },
    { at: () => track.querySelector<HTMLElement>('[data-col="01"]')!.offsetLeft, label: '03 · Stride' },
    { at: () => track.querySelector<HTMLElement>('.c-end')!.offsetLeft, label: 'Next stops' },
  ];
  const setWorld = gsap.quickSetter(world, 'x', 'px');
  // everything that follows the camera reads the track's actual x (scrub eases it behind the scroll)
  let lastX = NaN;
  const sync = () => {
    const x = -Number(gsap.getProperty(track, 'x'));
    if (x === lastX) return;
    lastX = x;
    setWorld(-worldX(x));
    emitJourneyX(x, measure().vwd);
    checkFirstViews();
  };
  const tween = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    onUpdate: sync,
    scrollTrigger: {
      trigger: journey,
      pin: true,
      scrub: 1,
      start: 'top top',
      end: () => `+=${distance() * measure().u}`,
      invalidateOnRefresh: true,
      onUpdate: (st) => {
        hudFill.style.width = `${st.progress * 100}%`;
        const x = st.progress * distance() + measure().vwd * 0.7;
        let label = stops[0]!.label;
        for (const s of stops) if (x >= (typeof s.at === 'function' ? s.at() : s.at)) label = s.label;
        if (hudLabel.textContent !== label) hudLabel.textContent = label;
        if (st.progress > 0.12) idle.pause(); else idle.play();
        sync();
      },
    },
  });
  setContainerAnimation(tween);
  ScrollTrigger.addEventListener('refresh', () => { lastX = NaN; sync(); });
  gsap.ticker.add(sync); // cheap when nothing moved; catches scrub frames that fire no callback

  // the figure turns to watch you leave
  gsap.to(figure, { rotationY: 40, ease: 'none', scrollTrigger: { trigger: journey, start: 'top top', end: () => `+=${measure().vwd * measure().u * 0.8}`, scrub: 1 } });

}
