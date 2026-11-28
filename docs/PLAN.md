# kovrax portfolio site: plan (for approval, no code yet)

Read on 28 Nov 2026 from the four local repos, their git logs and GitHub. Every number below was recounted here unless marked **TODO verify**.

---

## 0. Things I found that change the brief

Read these first. Several claims in the brief are slightly wrong, and a couple are privacy risks.

| # | Brief says | What's actually there | What the site does |
|---|---|---|---|
| 1 | "~95,000 lines" | Depends on what you count. All tracked text: **102,667**. Hand-written source + tests only (no docs, JSON, generated files or goldens): **≈78,800**. Lines added in git: **107,210**, removed **3,824** | Headline uses one stated definition, computed at build time. "~95k" doesn't appear anywhere. |
| 2 | "Every repo has a CLAUDE.md, most have BRAIN/PROGRESS" | Only **Stride** and **ModUpdater** track a CLAUDE.md. Kovtils and Switchboard have none, and Kovtils has no README either | "How I build" uses Stride and ModUpdater as its examples. Or you add the files to the other two first (your call). |
| 3 | Stride "local has newer commits not yet pushed" | GitHub `main` = `fa11523`, the same as local. The only unpushed thing is an untracked `docs/PROMPT_COACHING.md` | Nothing to do. |
| 4 | ModUpdater "38 commits in about 2 days" | 38 commits in **20.5 hours** (27 Nov 19:21 → 28 Nov 15:52), over two sessions | Use the true, stronger figure. |
| 5 | Privacy | Some repo docs contain personal details about the owner (one of them in a public repo) | The site never renders repo docs verbatim. It only reads PORTFOLIO.md, plus code excerpts from an allow-list. Owner decides whether to scrub the public one. |
| 6 | Kovtils GUI is "your own design" | It is, but the SDF rounded-rect renderer and shaders are **ported from Odin (BSD-3)**, credited in `THIRD_PARTY_NOTICES.md` | The exhibit says so in one line. The browser rebuild is our own CSS, not a port. |
| 7 | Switchboard: 7 commits on 28 Nov | First commit 17:01, merge 18:01. The work clearly happened before the first commit | Don't claim "built in an hour". Show the research and PoC as one day's output, labelled "first commit → PR merged". |
| 8 | Stars/followers threshold | You wrote **1000** (the brief's example was 10) | Use 1000, set in one config constant. |

---

## 1. Concept

**"The spec sheet."** The site is set like a printed engineering spec sheet that comes to life: crop marks, registration marks, tick rules, halftone and grain on a deep space blue ladder. Each project is a working exhibit you can play with, not a gallery. The narrative is one claim and four exhibits that prove it: *kovrax directs AI agents to ship careful software fast. Here's the evidence, and here's how.* Every number is computed from git at build time and carries its own footnote. That matches Stride's "every number has provenance", so honesty about the numbers is part of the show.

**Section order**

1. **Hero.** A CSS 3D scene: the skin on a platform ring, a receding dotted floor, extruded "kovrax", and an orbiting camera on scroll. Spec-sheet headline stats (projects, commits, days, lines). *Purpose: the hook.*
2. **Stat reveal.** The cinematic GitHub numbers (see 5b). *Purpose: the "wait, how?"*
3. **Exhibit 01: Stride.** "AI that refuses to make things up."
4. **Exhibit 02: Skyblock Mod Updater.** "A bug that became a principle."
5. **Exhibit 03: Switchboard.** "Intellectual honesty."
6. **Exhibit 04: Kovtils.** "Taste, and tuning from real data."
7. **How I build.** The workflow: CLAUDE.md, BRAIN, the decision log, PROGRESS ticks, parallel workstreams, tests and CI, plus the 21-day commit timeline. *Purpose: what separates this from prompting.*
8. **Latest from the workshop.** A live ledger of recent releases and commits. *Purpose: proof that the site grows.*
9. **Colophon / links.** How the site itself was built, the data's "updated" time, links (added at the end, as you asked).

Order rationale: Stride leads because it's the deepest. Switchboard sits before Kovtils so the two Minecraft-content exhibits aren't back to back.

---

## 2. Verified fact sheet

Dates are author dates (+0000). Line counts are raw lines including blanks, from `git ls-files`, excluding `.claude/skills/**` (vendored), lockfiles, Gradle wrapper and binaries.

### Totals (all four)
- **Commits: 107** (31 + 38 + 31 + 7). Span **8–28 Nov = 21 days**.
- **Active days: 10 of 21.** Longest streak **5 days** (8–12 Nov). Busiest day **27 Nov: 30 commits** (ModUpdater 27, Kovtils 3).
- Commit hours cluster 16:00–21:00, peaking at 20:00 (24 commits). *(I'd show weekday and hour rhythm but not call out times of day, since it hints at your routine. Your call.)*
- **Declared tests ≈ 959**: Stride 689 `def test_` (pytest collects more via parametrise: 774 at 1.0 per STATUS.md, "~840" per CHANGELOG; **TODO verify** with `pytest --collect-only`), ModUpdater 187 `@Test`, Kovtils 50, Switchboard 33. Playwright e2e isn't counted yet (**TODO**).
- Languages: Python, TypeScript/TSX, Kotlin, Java (+ CSS, SQL, GLSL).

### Stride: `garminstats`, private, 31 commits, 15–18 Nov
- Lines: Python 25,697 · TS/TSX/JS 10,446 · CSS 472 · SQL 366 · test Python 15,603. Excluded: `openapi.json` (7,727, generated), 6.5k chart snapshot goldens.
- Releases **1.0.0 (15 Nov), 1.1.0 and 1.2.0 (both 17 Nov)**, 1.3.0 unreleased — `CHANGELOG.md`.
- Stories:
  1. **Seven parallel agent workstreams.** Branches `ws/a-auth-sources` … `ws/g-packaging-evals` in separate worktrees, with an integrator owning the contract files. The ownership table is in `CLAUDE.md` "Layout and ownership". This is the strongest "How I build" exhibit there is.
  2. **Evals with oracle questions.** Oracle 25/25. Agent mode 23/25 (92%) on a free Gemini Flash Lite, up from 21/25 after tuning tool descriptions. The two misses are explained honestly — `docs/STATUS.md` "Eval caveat".
  3. **Honesty enforced by tests.** `missing_without_reason()` must return `[]` for every tool, there are no-secrets tests, and the synthetic athlete includes a prompt-injection activity name — `CLAUDE.md` rules 6, 8 and 9.
  4. **Coverage.** 99.16% analytics and 93.1% overall at 1.0 — `docs/STATUS.md`.
  5. **A real packaging bug found and fixed.** The 1.1.0 wheel shipped without the dashboard UI, so CI now builds the UI and installs the wheel into a clean venv — `CHANGELOG.md` 1.2.0.
- Also: 30 MCP tools (`docs/BRAIN.md`; the README intro still says "about 20", so that line needs fixing), coaching rules R1–R14 (`docs/COACHING.md`), first live API run found two parser bugs (`docs/DECISIONS.md` D7).
- Gaps: whether synth data includes GPS for a route map (**TODO verify** in `tests/fixtures/synth.py`). Playwright and axe test count (**TODO**).

### Skyblock Mod Updater: `modupdater`, public, 38 commits, 27–28 Nov
- Lines: Kotlin 5,817 · test Kotlin 3,769 · 187 tests. Modules `core`, `app`, `cli`.
- Stories:
  1. **The Odin crash → principle.** "Update all" put `Odin-0.4.1.jar` (26.3-only) on 26.2. The fix: `VersionRange` + `supportsMinecraft`, `Updater` verify refuses wrong-MC jars, `JarProbe` for MC-less GitHub picks, and a new `INCOMPATIBLE` status — `PROGRESS.md` Done, commits `647eab1`, `b5fedcf`, `5429a53`, `968b856` (28 Nov 13:19–13:26).
  2. **Verify before snapshot.** The flow was reordered so an offline or all-bad run leaves `mods/` untouched. Atomic same-drive moves, keep-last-3 — `BRAIN.md` decision log 27 Nov.
  3. **Never force-kill.** `taskkill` without `/F`, wait 60 s, poll every 2 s — `BRAIN.md`.
  4. **UI tested offscreen.** `ImageComposeScene` → PNGs so no window steals focus mid-game — `BRAIN.md`.
  5. **Decision log density.** 50+ dated decisions in about a day — `BRAIN.md` (**TODO** exact count at build).
- Honest notes it already carries: "not yet run on a real instance", "not yet clicked in the real app" — `PROGRESS.md`. Show these. They're the point.
- Weakness: the public README is two lines. Visitors who click through land on it, so fix it before launch.

### Kovtils: `m5`, private, 31 commits, 8–12 Nov + 27 Nov
- Lines: Java 9,425 · Kotlin 2,242 · test Java 877 · 50 tests.
- Stories:
  1. **The taste journey in commits** (9 Nov, 19:42 → 21:04): "Switch to a space blue theme" → "Flatten the look: no gradients" → "Replace settings with a click GUI" → "Draw like NoammAddons/Odin with deep-blue gra…" → "GUI redesign steps 1–2: subtract effects, one palette" → "port Odin's SDF rounded rects" → "interaction polish". That's a visible 80-minute arc.
  2. **Tuned from real data.** `450cac4` "Retune Watcher move and Livid call from a 21-run session". `e95223d` "recalibrate to post-0.27.2 data, import old runs". `tools/import_lunar_logs.py`.
  3. **Robust to other mods.** `1b7a685` "Catch the run end when another mod reprints the summary". It reads chat from the packet.
  4. **Plain player language.** `e7fab87` "Rewrite in-game text in plain player language".
- Gaps: exact Livid and Watcher timings for the replay (**TODO verify** in source; `aabf47c` mentions "hittable at 340 ticks"). There's no CLAUDE.md or README.

### Switchboard: `java-injection-poc`, public, MIT, 7 commits, 28 Nov
- Lines: Java 3,382 · test Java 688 · 33 tests (matches README). Research report 46.2 KB, 9 sections plus "Gaps in this research".
- Stories:
  1. **Muting real mods, honestly reported.** Skyblocker 6.11.0: 486 listeners, 22 HUD elements and 22 keys removed, **110 mixins left running**. AppleSkin: 1 listener, 8 mixins (muting barely helps) — README table.
  2. **Prior work credited.** `7c2179c` "Correct mixin-removal claims and credit prior work" (PR #1). Hotwire does more, and the README says so.
  3. **Load pipeline.** In-memory bytes → Ed25519 signature → optional hash pin → bytecode scan with reason → isolated classloader → GC-verified unload. Auto-unhook on Hypixel. Hash-chained audit log — README.
  4. **"What it doesn't do"** is a whole README section.

---

## 3. Design system

### Colour tokens (one file: `src/styles/tokens.css`, mirrored to `tokens.ts` for canvas/SVG)
Taken from the accepted intro (`obs/hyperframes/kovrax-depth/assets/lib.js`):

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#060B1F` | page background |
| `--n1` | `#0B1638` | sunken surface, floor |
| `--n2` | `#11245E` | panels |
| `--n3` | `#1A3A8A` | raised, hover, slabs |
| `--accent` | `#2870BD` | the one confident fill (enabled tiles, primary bars) |
| `--sky` | `#6FB1F2` | linework, rim light, dots, focus ring |
| `--ice` | `#E8F0FF` | text, highlights |
| `--ice-2` | ice at 72% | secondary text (as a solid mix, not alpha over panels) |
| `--good` / `--warn` / `--bad` | `#5FD08A` / `#E8B04B` / `#E5534B` | status only (chain break, ✗, INCOMPATIBLE). **TODO** contrast-check on `--n2` |

Contrast: ice on ink and on n2 passes AAA. Sky on ink passes AA for large text and lines only.

### Type
- **Display: Big Shoulders Display** (800/900, condensed) for hero, section numbers and stats. It's Stride's display face, which ties the family together, and extrudes well.
- **Text: Instrument Sans** (400/500/600).
- **Data: JetBrains Mono** (400/700) for numbers, ledgers and code.
- Self-hosted woff2, subset Latin, `font-display: swap`, display face preloaded. No Inter (that's on the never list).
- Scale (fluid `clamp`, 1.25 ratio): 12 · 14 · 16 · 20 · 25 · 31 · 39 · 61 · 96 · 160 (hero/stat numerals). Mono numerals use `tabular-nums`.

### Spacing, shape, depth
- 4 px base: 4 8 12 16 24 32 48 64 96 128. 12-column grid with print margins and visible crop marks at section corners.
- Radius 10 (tiles), 16 (panels), 999 (pills). **One soft shadow per panel**: `0 18px 40px -12px rgb(2 6 20 / .7)`.
- **Real depth** only where it means something: hero scene, exhibit "slabs" set back on Z, extruded numerals (stacked text-shadow layers in n3 → n1, built from tokens). Flat everywhere else.

### Motion
- Micro: 150 ms (hover), 200 ms (toggle/press), `cubic-bezier(.2,.7,.2,1)`.
- Scroll choreography: GSAP ScrollTrigger, scrubbed, at most one pinned section at a time. Lenis smooth scroll on desktop only, off with reduced motion.
- `prefers-reduced-motion`: no scrub, no orbit, no count-up. Final states show immediately, with a 200 ms opacity fade only.

### Texture and linework (all SVG or CSS, generated, no image downloads)
- Halftone: an SVG pattern, dot size varied by a gradient mask, used on slabs and behind numerals.
- Grain: one 128 px noise PNG (~6 KB) at low opacity, `mix-blend-mode: overlay`.
- Linework kit (`src/components/print/`): `CropMarks`, `RegMark`, `TickRule` (major/minor ticks with mono labels), `Hatch`, `Contours` (topographic lines, also used for the Stride route), `Dimension` (engineering dimension lines with arrows for "20.5 h").

### Never do
Violet→cyan or any gradient wash/stripe · glassmorphism or translucent panels · star fields · accent stripes on every surface · identical-card bento grids · Inter-plus-purple SaaS look · flat squares with no fill, radius, shadow or motion · voxels, block textures, the Minecraft font, item tooltips, game screens · other mods' logos or branding · text baked into canvas · tinting the skin's transparent overlay faces (it draws glassy boxes) · audio.

---

## 4. Exhibit specs

Every exhibit is an Astro island, hydrated with `client:visible`, keyboard operable, real DOM text. Each has a **"view source"** toggle showing a real excerpt from an allow-list (public repos only unless you approve private ones).

### Hero (≈1.5 days)
- **Interaction**: the scroll scrubs a camera orbit (±25°) and dolly; the pointer adds ≤3° parallax. Stats count up once, then sit as a spec block with crop marks and dimension lines.
- **Build**: port the intro's CSS 3D skin rig (`depth.js` approach: UV-mapped faces from the 64×64 `skin.png`, per-face shade table, blue ambient + sky rim, platform ring, contact shadow, dark slab backdrop). No three.js.
- **Mobile**: fixed camera with a slow idle sway, smaller rig, floor dots reduced. **Reduced motion**: static ¾ view, numbers shown at once.
- LCP is the "kovrax" heading text, not the 3D scene.

### Stride (≈3 days)
- **PMC chart**: CTL/ATL/TSB from the synthetic athlete. A scrubbable timeline (drag or arrow keys) shows that day's values in a mono readout.
- **Route**: drawn as SVG contour linework from synthetic GPS (no map tiles, no MapLibre: lighter, on-brand, no tile-provider terms). Falls back to an elevation profile if synth has no GPS (**TODO verify**).
- **Ask Stride (scripted)**: three canned questions. The answer streams in, and a **provenance card** unfolds (method, inputs, date range, n, evidence label). One answer shows `unavailable: reason`. Another shows the prompt-injection activity name rendered harmlessly as data.
- **Toggle "a typical answer vs Stride"**: the "typical" side is clearly labelled *illustrative, written for this page* and is not attributed to any real product.
- **Data**: `data/stride-demo.json`, exported once by a script run in the Stride repo against `tests/fixtures/synth.py`, then committed to the site repo. It's synthetic, so it's safe. No real Garmin data ever.
- **Mobile**: chart with tap-to-inspect, no drawer. **Reduced motion**: lines drawn complete.

### Skyblock Mod Updater (≈3 days)
- **Pipeline stepper**: scan → identify → check → verify → snapshot → swap. Six stations on a tick rule. Each step shows what really happens (batched hash call, SHA-512/1/256 + size + mod id, `mods-backup/<time>/`). Next/Prev buttons and ←/→ keys.
- **Odin crash replay**: the wrong jar goes in, the panel "crashes" (a stylised halftone tear and a red registration slip, not a Minecraft screen), then the fix replays: `fabric.mod.json` is read and the verdict flips to `INCOMPATIBLE: Needs MC 26.3`.
- **Range parser playground**: a text input for the range, a version input and a live ✓/✗ with the parse tree. A TS port of `VersionRange`, golden-tested against cases taken from the Kotlin tests.
- **Mobile**: vertical stepper. **Reduced motion**: crash shown as a still "before/after".

### Switchboard (≈2 days)
- **Audit chain**: 8 entries, each with prev-hash → hash (real SHA-256 in the browser via WebCrypto). Edit any field and every link from there turns red, with the break point marked. A "Restore" button. Fully keyboard operable.
- **Module load sequence**: pick "hello" (passes) or "sketchy" (calls `Runtime.exec`, rejected with the reason). Steps: bytes → Ed25519 verify → hash pin → bytecode scan → classloader → unload → "GC-verified: 0 classes left".
- **Mute table**: the real self-test numbers as printed bars ("removed" vs "mixins still running"), with the honest note.
- **Mobile**: chain as a vertical list. **Reduced motion**: no ripple, instant colour change.

### Kovtils (≈3 days)
- **Click GUI rebuild** in CSS/DOM: draggable category panels (pointer, plus keyboard move with arrows), modules as rounded tiles filled `--accent` when on, pill switches with sliding knobs, 150/200 ms fades. Matches the accepted look in your GUI memory. Uses no Odin assets or branding.
- **M5 run replay**: a scripted timeline driving the HUD: Watcher speed call (FAST/MEDIUM/SLOW), Livid hits (real Livid only), 3-2-1 cue, kill prediction. Play/pause/scrub. Timings come from source constants (**TODO verify**), labelled "replay of a representative run".
- **Taste timeline**: the 9 Nov commit arc as a strip of the actual commit messages and times.
- **Optional**: real screenshots from `./gradlew runShots` (needs your OK and a run on your PC).
- **Mobile**: GUI non-draggable and stacked, replay kept. **Reduced motion**: replay steps advance on click only.

### How I build (≈2 days)
- Stacked "documents" on Z (CLAUDE.md, BRAIN.md, PROGRESS.md, DECISIONS.md) fan out on scroll. Each shows a **curated, scrubbed** excerpt stored in the site repo (never fetched raw, because of the privacy issue in §0).
- The rule "tick only when built **and** tested **and** committed" animates a checkbox that refuses to tick until three lights are on.
- **Stride's seven workstreams** drawn as git lanes merging into `main`.
- **21-day commit timeline**: four lanes, one per repo, one dot per commit, hover or focus for message (public repos) or "private commit" (private repos, unless approved).

### Small touches (≈1.5 days)
- Ctrl+K palette (cmdk-style, own ~3 KB implementation): jump to sections, toggle motion, toggle print mode, copy links.
- `g` then a letter chords (g s = Stride…).
- **Print mode**: a print stylesheet plus an on-screen toggle that becomes a 2-page spec sheet.
- "Updated" stamp in the corner, like a print date.

---

## 5. Stack and architecture

### Choice: Astro 5 (static output) + React 19 islands + TypeScript
- **Astro over Next.js**: pages ship zero JS by default, islands hydrate when visible, and static output is plain cached files on Vercel. Next App Router can do static export but carries more runtime for no benefit here.
- **GSAP + ScrollTrigger** (free, including plugins, since the Webflow deal), **Lenis** (~3 KB).
- **CSS 3D over React Three Fiber**: it already worked in the intro, costs about 0 KB of library (three + R3F is ~180 KB gz), keeps real DOM text, and degrades gracefully for reduced motion. R3F would only win for real lighting or shaders, which the brief doesn't need. So the `threejs-webgl` skill isn't needed.
- Charts: `d3-shape` + `d3-scale` only (~15 KB), drawn as SVG. No visx and no MapLibre on this site.
- Tests: Vitest (data script, range parser, hash chain), Playwright (screenshots desktop 1440×900 and mobile 390×844, plus `@axe-core/playwright`), Lighthouse CI.

### Folder layout (new repo, name TBD, e.g. `KovraxDev/kovrax-site`)
```
src/
  pages/index.astro          single long page (+ /print)
  components/hero/  exhibits/{stride,modupdater,switchboard,kovtils}/  build/  reveal/  print/  ui/
  styles/tokens.css  global.css
  lib/tokens.ts  motion.ts  palette.ts
data/
  generated/stats.json       written by the build script (gitignored)
  seed/stats.json            committed last-resort fallback
  stride-demo.json           synthetic, exported once
  excerpts/*.md              curated, scrubbed doc and code excerpts
scripts/
  build-data.ts              runs before `astro build`
  lib/{github.ts, count.ts, history.ts, portfolio.ts, fallback.ts}
config/site.ts               repos list, thresholds, exclude globs, public/private policy
tests/  unit/  e2e/  screenshots/
.github/workflows/  ci.yml  daily-rebuild.yml
```

### Build-time data script (`scripts/build-data.ts`)
1. **Discover projects**: list repos for `KovraxDev` (token sees private ones). A repo becomes a project when it has `PORTFOLIO.md` at its root.
2. **Per project** (REST):
   - `PORTFOLIO.md` → parse frontmatter and sections.
   - `/languages`, `/releases`, `/commits` (all pages).
   - **Tarball of HEAD** (one request) → count lines by language (code/tests/docs, using the same exclude globs as §2) and declared tests (`def test_`, `@Test`, `test(`/`it(` in e2e), all in memory.
   - Per-commit additions and deletions via `/commits/{sha}` with exclude globs applied, to drop vendored and generated files. That's about 107 calls today, far under 5,000/hour.
3. **Contribution calendar** (GraphQL `contributionsCollection`): day cells. Private contributions arrive as counts only, which is fine.
4. **Derive** totals, active days, streaks, busiest day, hour × weekday grid, lines over time, speed stories (computed: "N commits in H hours" for each repo's densest window).
5. **Privacy filter**: private repos emit totals and dates only. Messages, excerpts and file names are stripped unless `config/site.ts` allows them per repo.
6. Write `data/generated/stats.json` with `generatedAt` and `source: "live" | "last-good" | "seed"`.

**Fallbacks**: if any GitHub call fails or rate-limits, fetch the **last good** `https://<site>/data/stats.json` from the live deployment. That's free, always the previous successful build. If that fails too, use `data/seed/stats.json`. The build never fails on GitHub trouble. The page shows "Updated 28 Nov 2026, 18:22 UTC", plus "(using last good data)" when it isn't live.

### Token
A **fine-grained PAT**, read-only (Contents: read, Metadata: read) on KovraxDev repos, stored as the Vercel env var `GITHUB_TOKEN` (Production + Preview, build-time only). It's never prefixed `PUBLIC_`, so Astro can't leak it to the client. A unit test greps `dist/` for `github_pat_` and fails the build if it's found.

### Live-update pipeline
- **On push/release in each project repo**: `.github/workflows/portfolio-deploy.yml`
  ```yaml
  name: portfolio-deploy
  on:
    push: { branches: [main] }
    release: { types: [published] }
  concurrency: { group: portfolio-deploy, cancel-in-progress: true }
  jobs:
    hook:
      runs-on: ubuntu-latest
      steps:
        - run: sleep 120   # debounce: a burst of pushes ends in one deploy
        - run: curl -fsS -X POST "${{ secrets.VERCEL_DEPLOY_HOOK }}"
  ```
  Concurrency with cancel-in-progress plus the 2-minute sleep means a 30-push day gives a handful of deploys, well under Hobby's 100/day.
- **Daily**: a scheduled GitHub Action in the site repo (`cron: '17 4 * * *'`) POSTs the same hook. I recommend this over Vercel Cron because it needs no serverless function, so the site stays 100% static. Vercel Cron (once a day on Hobby) is the fallback if you prefer it.
- **Vercel Hobby limits** (checked 28 Nov via search; **TODO re-read the live limits page** at M0): about 100 deployments/day, cron at most daily, 45 min max build, 100 GB/month Fast Data Transfer, 5k image transformations/month, non-commercial use only. Our build should take about 1–2 min. We don't use Vercel image optimisation: images are pre-sized AVIF/WebP at build.
- **Heavy media**: no video in v1. If you want clips later, use ≤1.5 MB AV1/WebM loops, lazy-loaded, or hosted as GitHub Release assets.

### PORTFOLIO.md template (repo root)
```markdown
---
schema: 1
title: Skyblock Mod Updater
tagline: One-button, rollback-safe mod updates for every Minecraft launcher.
status: v0.3 safety done          # free text shown on the status pill
stage: active                     # active | paused | shipped | proof-of-concept | archived
order: 2                          # position on the site
started: 2026-11-27
links:
  repo: https://github.com/KovraxDev/ModUpdater
  release: latest                 # or a URL
exhibit: modupdater               # which built-in exhibit to show; omit → generic card
share:                            # what the site may show from this repo
  commit_messages: true
  code_excerpts: [core/src/main/kotlin/dev/kovrax/modupdater/core/mod/VersionRange.kt]
screenshots:                      # paths in this repo, shown in order
  - path: docs/portfolio/mod-list.png
    alt: Mod list with update, up-to-date and incompatible rows
---

## Pitch
Two or three sentences in plain language.

## Highlights
- One line each, newest first. Cite a file or commit in brackets. [core/update/Updater.kt]

## Now working on
- LoaderAdvisor: update loader, older compatible version, or hold back.

## Honest notes
- Close + relaunch not yet tried on a real game.
```
Screenshots live in `docs/portfolio/` in each repo. They're refreshed by each repo's own render tooling (ModUpdater offscreen PNGs, `./gradlew runShots` for Kovtils, Playwright for Stride's dashboard in `--demo` mode). The site pulls whatever PORTFOLIO.md lists.

### CLAUDE.md block (add to each repo)
```markdown
## Portfolio (kovrax site)
`PORTFOLIO.md` at the repo root feeds the public portfolio site, which rebuilds on every push to main.
- When a feature lands or a release ships, update `PORTFOLIO.md` in the same commit: add a line to
  **Highlights** (cite the file or commit), update `status`, **Now working on** and **Honest notes**.
- Screenshots: re-render into `docs/portfolio/` with this repo's render command and list them under `screenshots`.
- Never put secrets, real personal data, real names or health data in PORTFOLIO.md or `docs/portfolio/`.
  Everything there is public, even in a private repo.
- Keep it true: only claim what is built, tested and committed.
```

### Performance budget
- First view: **≤ 70 KB JS gz** (hero + Lenis + GSAP core + ScrollTrigger). Exhibits lazy on visible, **≤ 40 KB each**.
- Fonts ≤ 120 KB total, preloaded display face only. CSS ≤ 30 KB. LCP < 2.0 s and CLS < 0.05 on mobile 4G.
- Lighthouse mobile ≥ 90 on all four categories (CI-gated). axe: 0 violations (Playwright-gated).

### 5b. Stat reveal spec

**Stats and how each is computed** (all from `stats.json`, never typed by hand):

| Stat | Computation |
|---|---|
| Projects | repos with PORTFOLIO.md |
| Commits | sum of `/commits` on default branches (merge commits included and labelled) |
| Lines written | sum of per-commit additions / deletions after exclude globs. Shown as "+107,210 / −3,824" style |
| Lines in the code today | tarball count, code + tests, no docs/generated/goldens |
| Tests | declared test functions, per language rule (footnote: "declared, not collected") |
| Languages | tarball line counts by language (not GitHub's byte-based `/languages`, which is footnoted as a cross-check) |
| Active days, longest streak, busiest day | from the union of commit dates (UTC) |
| Speed stories | densest window per repo: max commits within any 24 h, and first → last commit span |
| Releases | `/releases` count + latest tag |
| Stars, followers | **hidden until ≥ 1000** (`config/site.ts: thresholds.stars = 1000, followers = 1000`) |

**Honesty footnotes printed on the page**: blank lines are counted. Tests are declared, not executed. Commits are small on purpose (one task per commit), so commit count measures cadence, not size. Generated files and vendored agent skills are excluded, with the exclusion list linked. Private repos count as totals only.

**Choreography** (one pinned section, about 300 vh of scroll):
1. A blank sheet slides up; crop marks and registration marks draw in (stroke-dashoffset).
2. Tick rules extend. The big numerals print in turn (commits → days → lines → tests), each counting up with GSAP over 1.2 s, with a halftone "ink" fill.
3. The contribution heatmap prints cell by cell along the scroll (21 columns get highlighted inside the year grid).
4. Breakdowns slide on Z from the sheet: the language split as **one printed horizontal bar per repo** with tick labels, the hour × weekday rhythm as a halftone dot grid, a per-project Gantt across the 21 days, and lines over time as a cumulative step line.
5. Speed stories stamp in last, like inspection stamps: "38 commits / 20.5 h", "4 projects / 21 days".
- **Reduced motion**: no pin, everything in final state, heatmap complete.
- **Mobile**: no pin, each block reveals on enter, heatmap scrolls horizontally.

---

## 6. Assets checklist (from you)

- [x] Skin: `career/space-branding/obs/assets/skin.png` (64×64 RGBA, found)
- [ ] OK to reuse the intro's CSS 3D rig code (`obs/hyperframes/kovrax-depth/assets/depth.js`) as the hero's base
- [ ] Bio beyond "D1 Larper". Fine as a tagline, but I'd want one plain sentence too (your words)
- [ ] Links: GitHub, YouTube, Twitch, Discord (at the end, as you said)
- [ ] Private repo policy for Stride and Kovtils (not ticked on the form; see Q1)
- [ ] Permission to run Stride's synth exporter locally and commit synthetic output to the site repo
- [ ] Permission to run `./gradlew runShots` (Kovtils) and the ModUpdater preview render for screenshots
- [ ] Decide on the personal details in ModUpdater's public CLAUDE.md
- [ ] A better ModUpdater README (I can draft it in that repo's own session)
- [ ] Optional: a clip of anything real (a real update run, a real M5 HUD), only if you want video

---

## 7. Build order (each milestone ends with Playwright screenshots, desktop and mobile, for your review)

| M | What | Needs your OK for |
|---|---|---|
| **M0** | Install skills, create the site repo, scaffold Astro, tokens, fonts, print kit | the skill installs (list in brief), `npm create astro`, new GitHub repo |
| **M1** | **Hero + Stride exhibit** on seeded data, so you can judge the look early | — |
| **M2** | Data script (live GitHub, fallbacks, privacy filter) + **stat reveal** | creating the read-only PAT (you create it) |
| **M3** | Mod Updater exhibit (stepper, crash replay, range parser) | — |
| **M4** | Switchboard exhibit (audit chain, load sequence, mute table) | — |
| **M5** | Kovtils exhibit (GUI, run replay, taste timeline) | running `runShots` |
| **M6** | How I build, workshop ledger, Ctrl+K, chords, print mode | — |
| **M7** | PORTFOLIO.md + CLAUDE.md block + deploy Action in each repo; Vercel project, deploy hook, daily rebuild | each repo commit, Vercel project creation, secrets |
| **M8** | Perf and a11y hardening, Lighthouse/axe gates, links, launch on `*.vercel.app` | going public |

---

## 8. Open questions

1. **Private repos (Stride, Kovtils)**: totals only (my default), commit messages, or code excerpts? You left all three boxes unticked.
2. **Name and bio**: is "kovrax" lowercase everywhere? Is "D1 Larper" the visible tagline, and do you want a plain line under it?
3. **Site repo**: public `KovraxDev/kovrax-site` (it becomes a fifth exhibit of the process) or private?
4. **"How I build"**: should I add CLAUDE.md/BRAIN/PROGRESS to Kovtils and Switchboard first so "every repo" becomes true, or keep the section to the two that have them?
5. **ModUpdater's public CLAUDE.md** contains personal details. Scrub it going forward? History would still contain it unless rewritten, which its own CLAUDE.md forbids.
6. **Daily rebuild**: GitHub Actions schedule (recommended, keeps the site fully static) or Vercel Cron?
7. **Commit-hour rhythm**: show the weekday × hour grid, or weekday only (hours hint at your routine)?
8. **Domain**: `*.vercel.app` to start. Any preferred subdomain name?
