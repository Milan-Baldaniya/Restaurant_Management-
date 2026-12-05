# RESUME HERE (website v2). Overwrite at the end of every step, never append. Aim <= 60 lines, one item per line.

**Stamp:** 2026-12-05 | step: **G0, V1, L0 done; research Workflows R2/R4/R5/Dribbble finishing** | last site-code SHA: `ab70b9d` (last commit touching `src/`) | branch `main` | live `/` is blank + noindex: https://restaurant-management-ecru.vercel.app/
**Start:** (1) read this file; (2) `git log --oneline 3eb5de8..HEAD -- src` must be empty, else read the last 3 entries of `02-progress-log.md`; (3) do "Now".
**End:** update this file, the step status, `02-progress-log.md`, `01-decisions.md`; run `npm run docs:check`; commit; push (only to `origin` = Milan-Baldaniya/Restaurant_Management-, branch `main`; a push deploys to Vercel production).

## Precedence for `/` and any marketing visual
`.agents/rules/design-site.md` wins over `design-immersive.md`, `design-unslop.md` and the Material 3 parts of `AGENTS.md` (those govern product screens only). The site may use the brand orange `#F7761A` and the Restonu logo (`public/brand/`); the rest of the palette is undecided.

## Glossary
- **P0.x** setup steps; **G0** taste gate (done); **G1** Direction gate (24 h silence rule); **G2** hero on a real phone; **G3** launch; **L0** layout-diet branch; **R** research; **V** video/3D style study; **D** direction + design docs; **B** build; **Q** performance + QA pass. Details: `PLAN.md` section 3.
- **D-xx** = owner rulings, **D-Axx** = agent decisions (delegated); all in `01-decisions.md`. **RasoiDesk** = rasoidesk.in, the competitor the owner partly likes (only its hover/click "jelly" feel). Do not copy (`references/rasoidesk.md`).
- **Order-tracker nav** = default nav proposal: 5 steps (Scan, Order, Kitchen, Serve, Bill), bottom dock on mobile, fills on scroll (`PLAN.md` section 10).
- **8-s clips** = Flow/Gemini video is 3-10 s (Omni 1.2) or 4/6/8 s (Veo 3.1 Lite); plan films in 8-s units. **The owner runs Gemini/Flow/ChatGPT by hand from my prompts**; I process what he sends.
- **Five skills:** `cloudai-x/threejs-skills`, `bradautomates/claude-video` (watch), `JuneYaooo/rea-video`, `AustinZ21/cinematic-skills` (shot-director + still-to-film), `anthropics/skills` webapp-testing. Style packs: `D:\dev\3D-Styles-Pack`.
- **Frame Lab** = `scripts/framelab/framelab.mjs` (video files) + `scripts/framelab/livecapture.mjs` (live pages, CDP screencast); frames are git-ignored in `references/_frames/<id>/`.

## Now / Next / Later
- **Done:** P0.1-P0.3; Frame Lab + livecapture; **G0 taste board rated by the owner** (`strategy/taste-rules.md`, D-12); **V1** style study + `research/directors-bible.md` (its ranking is overridden by G0, see D-A10 and "G0 override" in `references/style-pack.md`). **L0 layout diet merged (`ab70b9d`):** the site is `src/app/(site)` (own root layout, `lang="hi-Latn"`, own CSS, no product providers or Material 3 tokens: M3 Tailwind classes like `bg-surface` render nothing there), the product is `src/app/(app)`; details `research/l0-layout-spike.md`. Picture This reviewed and NOT installed (D-A12); free video tools are previz only (D-A13).
- **Running (background Workflows; notified on completion, so do not poll):** R2 pins + skills reel (`references/pin-a-rosso.md`, `pin-b-menu-3d.md`, `pin-c-wake-the-beans.md`, `skills-reel.md`); R4 loved sites (`limeduo-brothmere-scrub.md`, `airpods-pro-desktop.md`, `savor-desktop.md`, `masque-desktop.md`, `rasoidesk-interactions.md`); R5 (`research/free-ai-media-tools-2026-12.md`, `component-libraries-2026-12.md`, `picture-this-review.md`); Dribbble diorama (`references/dribbble-restaurant-3d.md`). After a session reset, a missing page = that Workflow died: rerun it.
- **Now:** collect those results (spot-check 3 claims per page against frames), update `references/INDEX.md` + progress log, commit + push. Written already: D1 `strategy/self-questioning.md` (draft v1, revise after R4/R5) and D2 `design/copy-spine.md` (30 Hinglish options, 12 slots, owner picks).
- **Next:** D3 five or six concepts from `strategy/taste-rules.md` + D-A10 -> 6-frame storyboards -> ONE pick + one stolen mechanic -> one-day phone spike of the top two -> G1 (needs the Flow calibration result); design our own jelly/micro-interaction system (CSS `linear()` spring tokens + GSAP; recipes from `references/rasoidesk-interactions.md`; ReactBits hand-copied only per `research/component-libraries-2026-12.md`).
- **Later:** D4-D6 (design system, film script, hero asset prompts), B steps (hero = G2), Q pass, G3.

## Waiting on owner (what it blocks)
- WhatsApp + call numbers (blocks the CTA step; `CONTACT` in `src/lib/site.ts` is empty).
- **Copy spine pick:** one option per slot (1-12) from `design/copy-spine.md`, plus a gut check on the voice; blocks the D3 storyboards (24 h silence rule: I proceed with option 1 of each slot and log it).
- **Flow calibration test** (brief sent 2026-12-05: `assets/flow-calibration-test.md`, 3 free stills + 2 clips = 34 credits; files to `C:\Users\MILAN\Downloads\flow-test\`): decides whether the D-A10 look is feasible, so it blocks the D3 commit. Result page to write: `references/flow-calibration-result.md`.
- Later: clips/stills from my prompts, privacy/DPDP legal check, Hinglish proofreading, a low-end Android for hero + final QA ("haa mil jayega").
- Received 2026-12-05: taste ratings, Dribbble answer, "other options", RAM answer.

## Locked decisions (one line each; reasons in `01-decisions.md`)
- D-01 `/` is blank now; from the first build step WIP shows on `/` (noindex) per D-06. v1 (git `93021aa`) = ideas only, never restored.
- D-02 No product links on the site: no demo menu, demo kitchen or login. D-03 Hinglish only first, FAQ too (`lang="hi-Latn"`). D-04 CTA = WhatsApp + call-back form (leads inbox).
- D-05 AI tools = Google AI Pro + ChatGPT Plus only. D-06 WIP is live on `/`, noindex, push each step. D-07 **Quality + uniqueness first, performance in the later Q pass.**
- D-08 No real shoot: film direction + frame-by-frame script + 8-s clips, or three.js 3D/cartoon. D-09 Use the five skills + the style packs. D-10 Videos are read frame by frame, never from a thumbnail.
- D-12 Taste rules from G0 (`strategy/taste-rules.md`). D-13 RAM: I may close Chrome/other apps, **never the Antigravity IDE or the other Claude Code chat** (its 2.2 GB node process is another project's server). D-14 "Other options" = Flow + free tools + the skills.
- D-A01 Own design language for the site. D-A03 plain three.js (R3F 9 needs React 19). D-A04 gates G0-G3. D-A06 no LLM-drawn organic SVG art. D-A10 film look = photoreal-cartoon 3D + ink camera grammar + faceless mannequins, route B first.
- **Not decided:** concept/direction (leading hypothesis in `strategy/taste-rules.md`), fonts, palette, final nav, motion language.

## Non-negotiables
- No link from the site to `/r/*`, `/kitchen`, `/admin*`, `/platform*`. Hinglish copy, no English-SaaS filler or hype words.
- No invented proof: no customer counts, logos, testimonials, uplift %, "0% commission", "GST compliant", online UPI (`research/v1-carryover.md`).
- Not a copy of RasoiDesk, not v1. Every research claim has evidence (frame# + ms, code excerpt, URL) or `UNVERIFIED`.
- No third-party screenshots/frames/videos in git (`docs/website/references/_*/` is ignored).
- AI media: frame so the visible Google watermark is cropped off by the edge, never inpainted away (SynthID/C2PA stay); a short "AI-generated / illustrative" credit line on the site; no fabricated testimonials or lookalike faces.
- Never push to Raghunandan-Technologies, never force-push, never commit `.env*`, `supabase/backups/` or keys (scan the staged diff).
- Hindi/Gujarati text stays DOM text. One step = one commit + docs; never the whole site at once.

## Run and verify (repo `C:\Users\MILAN\Downloads\restaurant_management`)
- `npm run build`, `npx tsc --noEmit`, `npm run lint`, `npm run test:unit`, `npm run docs:check`. Docs-only steps: say "build/e2e N/A" in the report.
- E2E: `npx playwright test <spec> --project=laptop --project=mobile --project=tablet --workers=4 --reporter=line`. Port 3100: stop any stale `next start` first. Env: `PLAYWRIGHT_BROWSERS_PATH=D:\dev\.cache\playwright`, `PW_CHANNEL=chrome`; the test server runs with `TRANSLATE_ENABLED=false`.
- Live page capture: `node scripts/framelab/livecapture.mjs <id> <url> [--mobile] [--seconds N] [--speed N] [--mode wheel|scrollto] [--interact mod.mjs]`; one Chrome at a time (little RAM). Then `node scripts/framelab/framelab.mjs window <id> <startMs> <endMs>`.
- Lighthouse: `npx lighthouse <url> --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile --chrome-flags="--headless=new" --output=json --output-path=<file>`. `node scripts/check-landing-budget.mjs` is informational until the Q pass.
- Quirks: never push Windows paths with backslashes through `node -e` string replaces (they turn into tabs/newlines): use the Edit/Write tools; Git Bash mangles `/path` arguments to native programs (use `cygpath -m`); foreground `sleep` is blocked (use background tasks); `next build` and a test server fight over `.next`; after deleting routes run `rm -rf .next/types tsconfig.tsbuildinfo` before `tsc`.
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Skills to load
`unslop` (taste audit), `restonu-site-craft` (method), `gsap-*` for motion code, `motion-design`, `hyperframes*` (needs Node >= 22.19 + ffmpeg; portable Node at `D:\dev\tools\node22`), `web-design-guidelines`, the five skills (read each `LOCAL RULES` banner first; `research/third-party-skills.md`). `immersive-web` = research only (its restrictions are lifted for the site).

## Do not redo
v1 phone-mockup hero + saffron panel | demo/kitchen/login links | English copy | the M3 look on the site | RasoiDesk's nav pill, mascot, KOT/receipt/khata, hero | LLM-drawn organic SVG | judging motion from one screenshot | one-shot whole-site builds | cutting creative scope for performance before the Q pass | the flat-ink-in-painted-3D and pixel-HUD film styles, Hungry Tiger/Dishoom/CRED looks (owner hates them) | trusting the V1 ranking (G0 overrides it).
