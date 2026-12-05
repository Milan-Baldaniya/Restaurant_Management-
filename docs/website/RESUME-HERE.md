# RESUME HERE (website v2). Overwrite at the end of every step, never append. Aim <= 75 lines (docs:check fails above 80), one item per line.

**Stamp:** 2026-12-05 | step: **jelly v2 live; D2 copy v2 awaiting the owner's approval; D3 concepts done (pick proposed); his Flow files are being analysed** | progress: 12 of 29 plan steps done, about 28% by effort (`plan/steps.md`) | last site-code SHA: `d730269` (last commit touching `src/`) | branch `main` | live `/` is blank + noindex: https://restaurant-management-ecru.vercel.app/
**Start:** (1) read this file; after a session reset also `GLOSSARY.md` (every term), `PLAN.md` sections 3 and 10, `.agents/rules/design-site.md`, `strategy/taste-rules.md`; (2) `git status --short` (uncommitted pages are normal while Workflows run) and `git log --oneline <the SHA in the stamp>..HEAD -- src` must be empty, else read the last 3 entries of `02-progress-log.md`; (3) do "Now".
**End:** update this file, `02-progress-log.md`, `01-decisions.md` (and the step card once `plan/steps.md` exists); `npm run docs:check`; scan the staged diff for keys; `git remote -v` must show only Milan-Baldaniya/Restaurant_Management- (the trailing hyphen is part of the name); commit; push `main` (a push deploys to Vercel production).

## Precedence for `/` and any marketing visual
`.agents/rules/design-site.md` wins over `design-immersive.md`, `design-unslop.md` and the Material 3 parts of `AGENTS.md` (those govern product screens only). The site may use the brand orange `#F7761A` and the Restonu logo (`public/brand/`); the rest of the palette is undecided. Site code lives in `src/app/(site)` and `src/site`; the product is `src/app/(app)`.

## Terms (full list: `GLOSSARY.md`)
- **G0-G3** gates (G1 = Direction, 24 h silence rule); **D-xx** owner rulings, **D-Axx** my delegated decisions (`01-decisions.md`); **Route B** = the owner makes stills + 8-s Flow clips from my prompts, **Route A** = we build it in code (three.js).
- **Flow** = Google Flow (his Google AI Pro: Omni 1.2 / Veo 3.1 Lite clips, 50 + 1,000 credits). **RasoiDesk** = rasoidesk.in, do not copy (only its hover/click "jelly" feel is liked). **Frame Lab** = `scripts/framelab/` (video files + live pages, frames git-ignored in `references/_frames/<id>/`).

## Now / Next / Later
- **Status table:** `plan/steps.md` (29 steps, done / partial / not started, and how the percentages are made). Done: P0, G0, L0, V1-V2, R1-R4 (+ R5 partly), D1; the **jelly lab** and **jelly v2** (D-15, D-16, `d730269`: `src/site/motion/`, hidden `/lab/jelly`, DELETE BEFORE LAUNCH; lessons `design/interaction-lessons.md`); **D3** = six concepts + four judges (`strategy/concepts.md`; proposed pick Concept 4 "Ruka Rush" + the stolen mechanic "felt arrival" from Concept 5, D-A15). All research pages are verified (`references/INDEX.md`).
- **Running:** the Workflow `flow-calibration-analysis` (frame-by-frame analysis of the owner's Flow files in `C:\Users\MILAN\Downloads\flow test\`, the folder name has a space): pages `references/flow-calibration-clip.md` and `flow-calibration-stills.md`, each with a challenger pass. When it lands: spot-check, write `references/flow-calibration-result.md` (verdict on D-A10: mannequin look A vs ink figure B; he made the clip from the ink pair B/B2), update `plan/steps.md`, commit.
- **Now:** (1) the owner approves the copy lines in `design/copy-spine.md` (v2, six sections, D-17): NO D3 storyboard and no spike that shows copy before that; (2) then the visual storyboard of the pick from his own Flow stills, the phone spikes S2 (film stage on stand-in 9:16 plates) and S3 (Ting: bell + send + 250 ms ticket), then G1.
- **Next:** G1 -> D4 (fonts, palette, nav, motion language; the jelly numbers are decided) -> D5 (film script, hero asset prompts) -> D6 (step cards) -> B1 hero (G2 on a real phone + a low-end Android).
- **Later:** B steps, Q pass, G3. The S2 film-stage spike will use frames cut from the owner's OWN Flow clip (cropped so the watermark is outside, 12 fps WebP) instead of synthetic placeholders: real weight, real look.

## Waiting on owner (what it blocks)
- **Copy approval** (asked 2026-12-05 evening): pick A/B/C per slot in `design/copy-spine.md` or say "recommended"; the structure is approved (D-17), the lines are not. Blocks the D3 storyboards. There is NO silent-24-h default for copy.
- **Which film look:** Look A (faceless mannequin) or Look B (the ink-drawn man with a face, which he made his clip from)? Decides the cast of the concept and D-A10; asked together with the Flow analysis result.
- WhatsApp + call numbers (blocks the CTA step; `CONTACT` in `src/lib/site.ts` is empty).
- Optional: a 9:16 Still A + one 9:16 clip + where the visible watermark sits (`assets/flow-calibration-test.md` Step 3).
- Later: clips/stills from my prompts, privacy/DPDP legal check, Hinglish proofreading, a low-end Android for hero + final QA ("haa mil jayega").
- **How to talk to him:** short Hinglish with English terms; say what to check on his S24; ask only for what blocks; append his answers verbatim to `00-owner-brief.md`, then log the decision.

## Locked decisions (one line each; reasons in `01-decisions.md`)
- D-01 `/` is blank now; from the first build step WIP shows on `/` (noindex) per D-06; v1 (git `93021aa`) = ideas only. D-02 no product links on the site (no demo menu, demo kitchen, login). D-03 Hinglish only first, FAQ too. D-04 CTA = WhatsApp + call-back form.
- D-05 tools = Google AI Pro + ChatGPT Plus (D-14 widens it to free tools for previz). D-06 push each step. D-07 **quality + uniqueness first, performance in the Q pass.** D-08 no real shoot. D-09 use the five skills + style packs. D-10 videos frame by frame. D-11 decisions delegated to me.
- D-12 taste rules from G0. D-13 RAM: I may close Chrome/other apps, **never the Antigravity IDE or the other Claude Code chat** (its ~2 GB node process is another project's server). D-14 "other options" = Flow + free tools + the skills. **D-15 jelly and the site's motion kit are for the marketing site at "/" ONLY, never the admin, kitchen, guest menu or any product screen, and only where it matters** (`tests/unit/site-isolation.test.mjs`). **D-16 jelly feel: bottom-anchored, hover = small wobble, press = full, arrive on scroll, no ring, no cursor circle, simple cards.** **D-17 D2 structure: six sections over the 12 slots (Hero, Problems, Solution, How it works, Plans clarity, CTA); lines not yet approved.** **D-18 jelly numbers approved (0.14 / 4 / 4 / 0.85, hover 60%, arrive 28 px / 0.38 s; defaults in `src/site/motion/settings.ts`).** **D-19 the product's other pages keep the Material 3 design system and are not changed by website work.**
- D-A01 own design language for the site. D-A02/D-A11 layout split. D-A03 plain three.js (R3F 9 needs React 19). D-A04 gates. D-A05 one pick + one stolen mechanic. D-A06 no LLM-drawn organic SVG. D-A07 rule precedence. D-A08 Frame Lab numbers for UI motion only. D-A09 five skills installed with local safety edits. D-A10 film look = photoreal-cartoon 3D + ink camera grammar + faceless mannequins, route B first. D-A12 Picture This not installed. D-A13 free video tools previz only.
- **Decided:** the jelly feel and its numbers (D-16, D-18) and the six-section structure (D-17). **Proposed, open to his veto at G1:** the concept Ruka Rush + the stolen mechanic (D-A15). **Not decided:** the cast (mannequin A or ink figure B), the copy lines, fonts, palette, final nav.

## Non-negotiables
- No link from the site to `/r/*`, `/kitchen`, `/admin*`, `/platform*`. Hinglish copy, no English-SaaS filler or hype words.
- No invented proof: no customer counts, logos, testimonials, uplift %, "0% commission", "GST compliant", online UPI (`research/v1-carryover.md`).
- Not a copy of RasoiDesk, not v1. Every research claim has evidence (frame# + ms, code excerpt, URL) or `UNVERIFIED`.
- No third-party screenshots/frames/videos in git (`docs/website/references/_*/` is ignored).
- AI media: frame so the visible Google watermark is cropped off by the edge, never inpainted away (SynthID/C2PA stay); a short "AI-generated / illustrative" credit line on the site; no fabricated testimonials or lookalike faces.
- Never push to Raghunandan-Technologies, never force-push, never commit `.env*`, `supabase/backups/` or keys. Scan: `git diff --cached | grep -nE '(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY)'`.
- Hindi/Gujarati text stays DOM text. One step = one commit + docs; never the whole site at once. **Jelly only on "/" (D-15): never import `src/site` from product code.**

## Run and verify (repo `C:\Users\MILAN\Downloads\restaurant_management`)
- `npm run build`, `npx tsc --noEmit`, `npm run lint`, `npm run test:unit`, `npm run docs:check`. Docs-only steps: say "build/e2e N/A" in the report.
- E2E: `npx playwright test <spec> --project=laptop --project=mobile --project=tablet --workers=2 --reporter=line` (the full suite is 945 tests and takes hours here: run the specs your change touches; the site's own spec is `home-blank.spec.ts`; product-theme specs use `/admin/login`, not `/`). Port 3100: stop any stale `next start` first. Env: `PLAYWRIGHT_BROWSERS_PATH=D:\dev\.cache\playwright`, `PW_CHANNEL=chrome`; the test server runs with `TRANSLATE_ENABLED=false`.
- Live page capture: `node scripts/framelab/livecapture.mjs <id> <url> [--mobile] [--seconds N] [--speed N] [--mode wheel|scrollto] [--interact mod.mjs]`; one Chrome at a time (little RAM). Then `node scripts/framelab/framelab.mjs window <id> <startMs> <endMs>`.
- Lighthouse: `npx lighthouse <url> --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile --chrome-flags="--headless=new" --output=json --output-path=<file>`. `node scripts/check-landing-budget.mjs` is informational until the Q pass.
- Quirks: never push Windows paths with backslashes through `node -e` string replaces (they turn into tabs/newlines): use the Edit/Write tools; Git Bash mangles `/path` arguments to native programs (use `cygpath -m`); foreground `sleep` is blocked (use background tasks); `next build` and a test server fight over `.next`; after deleting routes run `rm -rf .next/types tsconfig.tsbuildinfo` before `tsc`; check free RAM before heavy work (D-13).
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Skills to load
`restonu-site-craft` (method + section acceptance tests), `unslop` (taste audit), `gsap-*` for motion code, `motion-design`, `hyperframes*` (needs Node >= 22.19 + ffmpeg; portable Node at `D:\dev\tools\node22`), `web-design-guidelines`, the five skills (read each `LOCAL RULES` banner first; `research/third-party-skills.md`). `immersive-web` = research only (its restrictions are lifted for the site).

## Do not redo
v1 phone-mockup hero + saffron panel | demo/kitchen/login links | English copy | the M3 look on the site | RasoiDesk's nav pill, mascot, KOT/receipt/khata, hero | LLM-drawn organic SVG | judging motion from one screenshot | one-shot whole-site builds | cutting creative scope for performance before the Q pass | the flat-ink-in-painted-3D and pixel-HUD film styles, Hungry Tiger/Dishoom/CRED looks (owner hates them) | trusting the V1 ranking (G0 overrides it) | installing Picture This.
