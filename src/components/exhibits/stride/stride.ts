// Stride exhibit behaviour: scrub the PMC (range input, pointer, keys), question tabs, typical-vs-Stride toggle,
// lines drawing in on first view. Reduced motion: no drawing, no word reveal; everything else works the same.
import { gsap, ScrollTrigger, reducedMotion } from '../../../lib/motion';

type Row = [string, number | null, number | null, number | null, number | null];

const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fmt = (v: number | null, sign = false) => (v == null ? '—' : `${sign && v > 0 ? '+' : ''}${v}`);

export function initStride(): void {
  const root = document.querySelector<HTMLElement>('[data-stride]');
  if (!root) return;
  const rows: Row[] = JSON.parse(root.querySelector('[data-series]')!.textContent!);
  const plot = root.querySelector<HTMLElement>('[data-plot]')!;
  const cursor = root.querySelector<HTMLElement>('[data-cursor]')!;
  const scrub = root.querySelector<HTMLInputElement>('[data-scrub]')!;
  const out = Object.fromEntries(
    [...root.querySelectorAll<HTMLElement>('[data-r]')].map((el) => [el.dataset.r!, el]),
  ) as Record<'d' | 'ctl' | 'atl' | 'tsb' | 'load', HTMLElement>;
  const last = rows.length - 1;

  const show = (i: number) => {
    const r = rows[Math.max(0, Math.min(last, i))]!;
    cursor.style.left = `${(i / last) * 100}%`;
    out.d.textContent = fmtDate(r[0]);
    out.ctl.textContent = fmt(r[1]);
    out.atl.textContent = fmt(r[2]);
    out.tsb.textContent = fmt(r[3], true);
    out.load.textContent = fmt(r[4]);
    scrub.setAttribute('aria-valuetext', `${fmtDate(r[0])}: fitness ${fmt(r[1])}, fatigue ${fmt(r[2])}, form ${fmt(r[3], true)}`);
  };
  scrub.addEventListener('input', () => show(Number(scrub.value)));
  const fromPointer = (e: PointerEvent) => {
    const b = plot.getBoundingClientRect();
    const i = Math.round(((e.clientX - b.left) / b.width) * last);
    scrub.value = String(Math.max(0, Math.min(last, i)));
    show(Number(scrub.value));
  };
  plot.addEventListener('pointermove', fromPointer);
  plot.addEventListener('pointerdown', fromPointer);
  show(last);

  // ---- question tabs (roving tabindex, arrow keys) ----
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!);
  let mode: 'stride' | 'typical' = 'stride';
  const select = (k: number, focus = false) => {
    tabs.forEach((t, i) => {
      const on = i === k;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[i]!.hidden = !on;
      panels[i]!.dataset.modeView = mode;
    });
    if (focus) tabs[k]!.focus();
    reveal(panels[k]!);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const to = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % n
        : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (i - 1 + n) % n
        : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (to >= 0) { e.preventDefault(); select(to, true); }
    });
  });

  // ---- typical vs Stride ----
  const segs = [...root.querySelectorAll<HTMLButtonElement>('[data-mode]')];
  segs.forEach((s) =>
    s.addEventListener('click', () => {
      mode = s.dataset.mode as typeof mode;
      segs.forEach((x) => x.setAttribute('aria-pressed', String(x === s)));
      panels.forEach((p) => (p.dataset.modeView = mode));
      const open = panels.find((p) => !p.hidden);
      if (open) reveal(open);
    }),
  );

  // ---- motion ----
  function reveal(panel: HTMLElement) {
    if (reducedMotion()) return;
    const view = panel.querySelector<HTMLElement>(mode === 'stride' ? '.stride' : '.typical');
    if (!view) return;
    gsap.fromTo(view.children, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, ease: 'power3.out', stagger: 0.06, overwrite: true });
  }

  // ---- exploded view: the chart's layers pulled apart on Z, like an engineering drawing ----
  const pmc = root.querySelector<HTMLElement>('.pmc')!;
  const stack = root.querySelector<HTMLElement>('[data-stack]')!;
  const lyrs = [...root.querySelectorAll<HTMLElement>('[data-lyr]')];
  const btn = root.querySelector<HTMLButtonElement>('[data-explode]')!;
  const narrow = () => window.matchMedia('(max-width: 600px)').matches;
  const explode = (on: boolean, instant = reducedMotion()) => {
    btn.setAttribute('aria-pressed', String(on));
    if (on) pmc.dataset.exploded = ''; else delete pmc.dataset.exploded;
    const gap = narrow() ? 30 : 54;
    const d = instant ? 0 : 1.1;
    gsap.to(stack, on
      ? { rotationX: 58, rotationZ: -18, scale: narrow() ? 0.66 : 0.68, y: narrow() ? 14 : 34, duration: d, ease: 'power3.inOut' }
      : { rotationX: 0, rotationZ: 0, scale: 1, y: 0, duration: d, ease: 'power3.inOut' });
    lyrs.forEach((l, i) => gsap.to(l, { z: on ? i * gap : 0, duration: d, ease: 'power3.inOut', delay: instant ? 0 : (on ? i : lyrs.length - 1 - i) * 0.05 }));
  };
  btn.addEventListener('click', () => explode(btn.getAttribute('aria-pressed') !== 'true'));

  if (reducedMotion()) return;
  const lines = root.querySelectorAll<SVGPathElement>('[data-draw]');
  gsap.set(lines, { strokeDasharray: 1, strokeDashoffset: 1 });
  const tsb = root.querySelector('.tsb');
  gsap.set(tsb, { opacity: 0 });
  ScrollTrigger.create({
    trigger: plot,
    start: 'top 70%',
    once: true,
    onEnter: () => {
      // arrive exploded, draw each layer, then collapse into the readable chart
      explode(true, true);
      const sweep = { i: 0 };
      gsap.timeline({ defaults: { ease: 'power2.inOut' } })
        .to(tsb, { opacity: 0.9, duration: 0.6 }, 0.3)
        .to(lines, { strokeDashoffset: 0, duration: 1.4, stagger: 0.2 }, 0.4)
        .add(() => explode(false), 2.1)
        .to(sweep, { i: last, duration: 1.2, onUpdate: () => show(Math.round(sweep.i)) }, 2.3);
    },
  });
}
