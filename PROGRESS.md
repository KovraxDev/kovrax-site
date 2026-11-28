# PROGRESS

Tick `[x]` only when built **and** checked **and** committed.

## Now
- [ ] M2: build-time data script + the museum stop. Built, tested on fixtures and committed. Left:
  - **First live run.** Every token so far has been created with "Public repositories" access, so `stride` and `kovtils` return 404 and the script falls back to the seed (by design). The token needs "All repositories" or all four selected, Contents: read. Then `npm run data` and compare with the seed.
  - **Museum redo (owner, 28 Nov 2026):** "not the biggest fan, it feels empty and 2D." Wants it properly 3D, cinematic, "like an AI video, almost like something out of Higgsfield AI". Keep the idea of a **top-down view blowing the cobwebs off the book**. **Text in the book is too small.** Owner's call: for another day.

## Next
- [ ] M3: Mod Updater exhibit
- [ ] M4: Switchboard exhibit
- [ ] M5: Kovtils exhibit
- [ ] M6: How I build, workshop ledger, Ctrl+K, print mode
- [ ] M7: PORTFOLIO.md + deploy hooks in each repo, Vercel project
- [ ] M8: perf/a11y gates, links, launch

## Done
- [x] M2 (all but the live run): `scripts/build-data.ts` (npm prebuild) pulls commits, releases, languages, the contribution calendar and HEAD tarballs; counts lines and declared tests with `excludeGlobs`; derives totals, streak, busiest day, rhythm, lines over time and speed stories; writes `data/generated/stats.json`. Fallbacks live → last good `/data/stats.json` from the deployed site (`SITE_URL`) → seed, never failing. Privacy by construction (no messages, SHAs, file names or code in any record; private repos dates only, no tag names). Seed computed from local git by `scripts/make-seed.ts`. `postbuild` scans dist/ for token-like strings. 44 unit tests on fixtures (`npm test`, node:test, no new dependencies). Hero and monoliths read the generated stats with an "Updated …" stamp. **Stop 02, the museum:** a train rides with you across the landscape and through the museum doors, parks in the hall; Vol. I lies on a plinth under cobwebs, a gust blows them off, the cover opens and three pages turn (numbers count up, calendar prints cell by cell with the 21 days magnified, rhythm, language bars, timeline + ledger, speed stamps, honesty footnotes). All scroll-driven and reversible. Phones: the pages stacked; reduced motion: final states. Checked at 1440×900, 1440×540 (vertical) and 375×812, no overflow. First-view JS ≈ 55 KB gz. **Not yet checked:** reduced motion in a real browser setting, frame rate in a real browser, Lighthouse, axe.
- [x] M1: hero + Stride exhibit. Hero: CSS 3D set generated at build time (skin model, contour wall, hatched slab, dotted floor, platform rings, contact shadow), scroll-scrubbed camera orbit, pointer parallax, idle figure, count-up spec block on seed stats. Stride: 12-month PMC drawn at build time from the synthetic athlete, scrubber (range input, pointer, keys), three scripted questions with real tool output and provenance cards, typical-vs-Stride toggle (typical side labelled illustrative), injection-name strip, sourced facts ledger. Checked at 1440×900 and 375×812, no overflow. First-view JS ≈ 52 KB gz. Design sheet moved to /system. **Not yet checked:** reduced motion in a real browser setting, Lighthouse, axe (needs Playwright).
- [x] M0: Astro 7 + React 19 + TS scaffold (static), tokens, self-hosted fonts, print linework kit (crop marks, registration mark, tick rule, hatching, halftone, contours, dimension line), design-system sheet at `/`. Checked at 1440×900 and 375×812, no horizontal overflow.

- [x] M1.1 (owner: "not 3D or fancy enough"): real extruded 3D type (`Extrude.astro`, layered on Z), stats as 3D monoliths standing in the set, a pinned scroll flight (orbit, crane, dolly) on desktop with the wordmark turning, intro swoop + monolith rise + wave; physical panels with real thickness edges, fly-in from depth and pointer tilt (`src/lib/depth.ts`); exhibit numerals extruded; Stride chart splits into four layers with an exploded 3D view (auto on first view, then a toggle). Checked at 1440×900 and 375×812.

- [x] M1.2 (owner: new colours + "landscape"): printed-paper palette (warm stock, near-black ink, one red spot) replaces the blue ladder everywhere; the page is now one sideways journey across a 3D printed landscape: contour-map ground, four engraved ridge layers at real depths (static SVGs from `src/pages/terrain/`), the skin on a red platform, stat monoliths, a survey post per exhibit, HUD with progress. Stride re-laid as four columns along the route. Phones and reduced motion get a vertical page with the landscape as a banner. Checked at 1440×900 and 375×812.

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

- 2026-11-28: Desktop hero pins for 140% of a viewport and scrubs the camera. Mobile has no pin (gentle orbit only).

- 2026-11-28: Palette changed to "printed paper" at the owner's request (they chose it over graphite/lime, black/red and teal/amber). Supersedes the deep-blue decision; `--spot-label` #bf3420 is the red for text and for fills carrying small text.
- 2026-11-28: Landscape = horizontal scroll + terrain (owner's choice). One 900-px design space scaled by viewport height; world and track share x so posts line up with columns. Landscape mode is decided in an inline head script before first paint (no layout shift); without JS the page is vertical.
- 2026-11-28: The ground plane stays under ~64 Mpx; a larger one was silently dropped by the GPU.

- 2026-11-28: Performance (owner saw ~2 fps): never animate `perspective-origin` (every 3D layer re-rasterises each frame); no blend modes on the full-screen grain; skin faces shaded with flat colour layers, not `filter` + 999px inset shadows; ground and ridge layers smaller and unmasked; the moving world is `will-change: transform`. Owner to re-test in a real browser.

- 2026-11-28: M2 needs no new dependencies: Node 24 runs the TypeScript scripts directly, `node:test` runs the tests, and a small tar reader + glob matcher replace packages. `scripts/` and `tests/` are left out of `astro check` (no @types/node installed).
- 2026-11-28: The seed is computed from local git with the same code as the live script (`npm run seed -- stride=… ModUpdater=… java-injection-poc=… kovtils=…`), not typed. Lines written = +94,371 / −6,283 after exclusions (the plan's 107,210 counted everything).
- 2026-11-28: Merge commits count as commits but not as lines (their diff repeats the merged branch). Speed stories show only clusters of ≥10 commits: Switchboard's 7-in-an-hour follows work done before its first commit (plan §0 #7).
- 2026-11-28: Private repos: speed-story times are cut to dates and release tag names are dropped; a test checks the committed seed too.
- 2026-11-28: The stat reveal is a museum, not a spec sheet (owner: "a train ride into the museum, blow off cobwebs, a 3D book that shows the data, very over the top"). Scenes are pure functions of the journey's x, so scrolling back rewinds them. The world stands still while the opaque hall fills the screen, so the landscape stays ≈12k px (ground 12,500 × 3,400 ≈ 42 Mpx, under the 3D layer limit).
- 2026-11-28: `onFirstView` also fires by position: triggers inside the horizontal container were missed when the page loaded already scrolled past them (affected Stride too).
- 2026-11-28: The "Updated" stamp says "(using last good data)" or "(using seed data from local git)" when not live, so the two fallbacks are told apart.
- 2026-11-28: First live run: the token saw only the public repos, so the script refused (a missing known repo is an error, never a silent drop) and the build used the seed. A dry run on the public repos (`scripts/dry-run.ts`) matched the seed exactly (commits, merges, ±lines, code/test lines, declared tests).
- 2026-11-28: GitHub's contribution calendar showed 13 contributions for the year against 45 public commits (it only counts commits whose author email is linked to the account). The page uses it only when it covers the window's commits; otherwise the calendar is built from commits.

## Backlog
- Trim font subsets (latin only) if the CSS budget gets tight.
- Playwright + axe + Lighthouse CI (needs browser download; ask first).
- `@types/node` (dev, types only) so `astro check` can cover `scripts/` and `tests/` (ask first).
- Set `SITE_URL` in Vercel once the site has a URL, so builds can fall back to the last good stats.
