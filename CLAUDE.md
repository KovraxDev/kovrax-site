# kovrax-site: read this first

The kovrax portfolio site. Astro (static) + React islands + TypeScript. Hosted on Vercel Hobby.

## Start of every session
1. Read `docs/PLAN.md` (the approved plan) and `PROGRESS.md` (what's done and next).
2. Work on the top item in **Now**. Don't start something else without asking.

## Rules
- **Colours, type, spacing and motion live only in `src/styles/tokens.css`** (mirrored in `src/lib/tokens.ts`). No raw hex anywhere else.
- **Look:** printed paper (warm stock, ink, one red spot colour) and a sideways journey across a 3D contour landscape. The earlier deep-blue look was replaced at the owner's request.
- **Never do** (rejected before): gradient washes, violet→cyan, glass panels, star fields, accent stripes everywhere, bento grids of identical cards, Inter + purple, flat squares with no fill/shadow/motion, anything that looks like a Minecraft game (voxels, block textures, MC font, tooltips), other mods' logos.
- **Numbers are computed, never typed.** Anything estimated is labelled. Never round up.
- **Privacy:** no secrets, tokens, `.env`, emails, real names or real Garmin data. Private repos (Stride, Kovtils) show totals only. Never render another repo's docs verbatim; use curated excerpts in `data/excerpts/`.
- **Static first.** No per-visitor API calls. The GitHub token is build-time only and never `PUBLIC_`.
- **Check visuals by rendering:** screenshot each section at 1440×900 and 375×812 and look before calling it done.
- Reduced motion = final states at once, still beautiful. Every exhibit works by keyboard. Real text, not canvas text.
- Ask before installing anything, creating accounts/repos/deployments, or pushing to main.

## Workflow
- One task at a time: build it, test it, tick it in `PROGRESS.md`, commit.
- New decision → add it to `PROGRESS.md → Decisions` with the date and reason.
