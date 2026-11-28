# PROGRESS

Tick `[x]` only when built **and** checked **and** committed.

## Now
- [ ] M2: build-time data script + stat reveal (needs: owner creates a read-only GitHub token)

## Next
- [ ] M3: Mod Updater exhibit
- [ ] M4: Switchboard exhibit
- [ ] M5: Kovtils exhibit
- [ ] M6: How I build, workshop ledger, Ctrl+K, print mode
- [ ] M7: PORTFOLIO.md + deploy hooks in each repo, Vercel project
- [ ] M8: perf/a11y gates, links, launch

## Done
- [x] M1: hero + Stride exhibit. Hero: CSS 3D set generated at build time (skin model, contour wall, hatched slab, dotted floor, platform rings, contact shadow), scroll-scrubbed camera orbit, pointer parallax, idle figure, count-up spec block on seed stats. Stride: 12-month PMC drawn at build time from the synthetic athlete, scrubber (range input, pointer, keys), three scripted questions with real tool output and provenance cards, typical-vs-Stride toggle (typical side labelled illustrative), injection-name strip, sourced facts ledger. Checked at 1440×900 and 375×812, no overflow. First-view JS ≈ 52 KB gz. Design sheet moved to /system. **Not yet checked:** reduced motion in a real browser setting, Lighthouse, axe (needs Playwright).
- [x] M0: Astro 7 + React 19 + TS scaffold (static), tokens, self-hosted fonts, print linework kit (crop marks, registration mark, tick rule, hatching, halftone, contours, dimension line), design-system sheet at `/`. Checked at 1440×900 and 375×812, no horizontal overflow.

## Decisions
- 2026-11-28: Astro static + React islands, CSS 3D hero (no three.js), d3-shape/d3-scale only for charts, no MapLibre. Why: smallest JS, real DOM text, proven in the stream intro.
- 2026-11-28: Repo public; private repos show totals only (owner's answers).
- 2026-11-28: `--accent-label` #276db8 for fills that carry small ice text. #2870bd with ice text is 4.43:1 (fails AA); #276db8 is 4.62:1 and looks the same.
- 2026-11-28: Grain is an inline SVG noise data URI, not an image file (no extra request).
- 2026-11-28: Stars/followers threshold 1000 (owner's answer), in `config/site.ts`.

- 2026-11-28: Exhibits are Astro + small vanilla TS, not React, unless one needs React (Kovtils GUI maybe). Why: React adds ~68 KB gz; the Stride chart is computed at build time and needs only ~1.3 KB of script.
- 2026-11-28: Stride demo data comes from Stride's own dashboard API in --demo mode (`scripts/export_stride_demo.py`, run with Stride's venv), trimmed by `scripts/trim-stride-demo.mjs`, which refuses non-demo exports. The "unavailable" example uses the same synthetic athlete without the optional Garmin Connect data.
- 2026-11-28: Hero lede drops "that real people run" from the brief's pitch: ModUpdater's update run and Switchboard's muting aren't yet tried on a real setup (their own notes say so).
- 2026-11-28: The hero name moves in but never fades in, because it is the LCP element.

## Backlog
- Trim font subsets (latin only) if the CSS budget gets tight.
- Playwright + axe + Lighthouse CI (needs browser download; ask first).
