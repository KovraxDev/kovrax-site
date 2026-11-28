# PROGRESS

Tick `[x]` only when built **and** checked **and** committed.

## Now
- [ ] M1: hero (CSS 3D skin scene) + Stride exhibit on seeded data

## Next
- [ ] M2: build-time data script + stat reveal
- [ ] M3: Mod Updater exhibit
- [ ] M4: Switchboard exhibit
- [ ] M5: Kovtils exhibit
- [ ] M6: How I build, workshop ledger, Ctrl+K, print mode
- [ ] M7: PORTFOLIO.md + deploy hooks in each repo, Vercel project
- [ ] M8: perf/a11y gates, links, launch

## Done
- [x] M0: Astro 7 + React 19 + TS scaffold (static), tokens, self-hosted fonts, print linework kit (crop marks, registration mark, tick rule, hatching, halftone, contours, dimension line), design-system sheet at `/`. Checked at 1440×900 and 375×812, no horizontal overflow.

## Decisions
- 2026-11-28: Astro static + React islands, CSS 3D hero (no three.js), d3-shape/d3-scale only for charts, no MapLibre. Why: smallest JS, real DOM text, proven in the stream intro.
- 2026-11-28: Repo public; private repos show totals only (owner's answers).
- 2026-11-28: `--accent-label` #276db8 for fills that carry small ice text. #2870bd with ice text is 4.43:1 (fails AA); #276db8 is 4.62:1 and looks the same.
- 2026-11-28: Grain is an inline SVG noise data URI, not an image file (no extra request).
- 2026-11-28: Stars/followers threshold 1000 (owner's answer), in `config/site.ts`.

## Backlog
- Trim font subsets (latin only) if the CSS budget gets tight.
- Playwright + axe + Lighthouse CI (needs browser download; ask first).
