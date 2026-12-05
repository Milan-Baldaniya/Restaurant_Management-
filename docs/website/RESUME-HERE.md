# RESUME HERE (website v2). Overwrite at the end of every step, never append. Aim <= 60 lines, one item per line.

**Stamp:** 2026-12-05 | step: **P0.3 done**, G0 board built (waiting for the owner) | last site-code SHA: `3eb5de8` (last commit touching `src/`) | branch `main` | live `/` is blank + noindex: https://restaurant-management-ecru.vercel.app/
**Start:** (1) read this file; (2) `git log --oneline 3eb5de8..HEAD -- src` must be empty, else read the last 3 entries of `02-progress-log.md`; (3) do "Now".
**End:** update this file, the step status, `02-progress-log.md`, `01-decisions.md`; run `npm run docs:check`; commit; push (only to `origin` = Milan-Baldaniya/Restaurant_Management-, branch `main`; a push deploys to Vercel production).

## Precedence for `/` and any marketing visual
`.agents/rules/design-site.md` wins over `design-immersive.md`, `design-unslop.md` and the Material 3 parts of `AGENTS.md` (those govern product screens only). The site may use the brand orange `#F7761A` and the Restonu logo (`public/brand/`); the rest of the palette is undecided.

## Glossary
- **P0.x** setup steps; **G0** taste gate; **G1** Direction gate (24 h silence rule); **G2** hero on a real phone; **G3** launch; **L0** layout-diet branch; **R** research; **V** video/3D style study; **D** direction + design docs; **B** build; **Q** performance + QA pass. Details: `PLAN.md` section 3.
- **D-xx** = owner rulings, **D-Axx** = agent decisions (delegated); all in `01-decisions.md`.
- **RasoiDesk** = rasoidesk.in, the competitor the owner likes. Its "nav morph" = full-width bar that turns into a floating pill after 40 px of scroll. Do not copy (`references/rasoidesk.md`).
- **Order-tracker nav** = default nav proposal: 5 steps (Scan, Order, Kitchen, Serve, Bill), bottom dock on mobile, fills on scroll (`PLAN.md` section 10).
- **8-s clips** = Google Flow/Gemini video is 3-10 s (Omni 1.2) or 4/6/8 s (Veo 3.1 Lite); plan films in 8-s units. **The owner runs Gemini/Flow/ChatGPT by hand from my prompts**; I process what he sends.
- **Five skills:** `cloudai-x/threejs-skills`, `bradautomates/claude-video` (watch), `JuneYaooo/rea-video`, `AustinZ21/cinematic-skills` (shot-director + still-to-film), `anthropics/skills` webapp-testing. Style packs: `D:\dev\3D-Styles-Pack`.

## Now / Next / Later
- **Done (P0.3):** FFmpeg 9.1 (winget; `%LOCALAPPDATA%\Microsoft\WinGet\Links`), portable Node 22.23.5 (`D:\dev\tools\node22`, first on PATH only for HyperFrames; global Node stays 22.14), HyperFrames `doctor` passes (telemetry off; free RAM only ~0.8 GB: close apps before renders). The five skills passed a read-only security review (all SAFE_WITH_CAVEATS) and are installed at project level with local safety edits: see `research/third-party-skills.md` (read each skill's `LOCAL RULES` banner before use). Nothing needing pip/yt-dlp/models is installed yet.
- **Running (background Workflows, started 2026-12-05):** R2 frame analysis (writes `references/pin-a-rosso.md`, `pin-b-menu-3d.md`, `pin-c-wake-the-beans.md`, `skills-reel.md`, each verified by a challenger) and V1 style-pack study (writes `references/style-<8 packs>.md`, `research/directors-bible.md`, appends "V1 verdict" to `references/style-pack.md`). When they finish: read the results, spot-check, update `references/INDEX.md`, progress log, commit + push.
- **Now:** ask the owner to rate the **G0 taste board** `docs/website/references/_taste/index.html` (local, git-ignored, 20 stills, love/meh/hate + one line each, "Copy my ratings") and paste the result; write his verdicts to `strategy/taste-rules.md` (<= 20 lines).
- **Next:** L0 layout-diet branch; R/V Workflows: Frame Lab exists (`scripts/framelab/framelab.mjs`), the three pins have an overview-pass analysis (`references/pins-frame-analysis.md`); next dense ms windows + challenger check, the skills reel (`_frames/skills-reel` is prepared), style-pack study (Watch/REA on local files first), RasoiDesk live capture, <= 8 sites.
- **Later:** D concepts -> G1; hero asset prompts; B build steps (hero = G2); Q pass; G3.

## Waiting on owner (what it blocks)
- Taste ratings for 12-16 stills (blocks G0). WhatsApp + call numbers (blocks the CTA step; `CONTACT` in `src/lib/site.ts` is empty).
- Video or screen-recording of Dribbble shots 24766664 + 26708253 (AWS WAF blocks bots; blocks only R2 for those two).
- A low-end Android for hero + final QA (owner: "haa mil jayega"). His "other options" for 3D/video generation (he said "mere pass other options bhi hain": ask what they are before D3).
- Later: AI clips/stills from my prompts, privacy/DPDP legal check, Hinglish proofreading.

## Locked decisions (one line each; reasons in `01-decisions.md`)
- D-01 `/` is blank now; from the first build step WIP shows on `/` (noindex) per D-06. v1 (git `93021aa`) = ideas only, never restored.
- D-02 No product links on the site: no demo menu, demo kitchen or login. D-03 Hinglish only first, FAQ too (`lang="hi-Latn"`). D-04 CTA = WhatsApp + call-back form (leads inbox).
- D-05 AI tools = Google AI Pro + ChatGPT Plus only. D-06 WIP is live on `/`, noindex, push each step. D-07 **Quality + uniqueness first, performance in the later Q pass.**
- D-08 No real shoot: film direction + frame-by-frame script + 8-s clips, or three.js 3D/cartoon. D-09 Use the five skills + the style packs. D-10 Videos are read frame by frame, never from a thumbnail.
- D-A01 Own design language for the site. D-A03 plain three.js (R3F 9 needs React 19). D-A04 gates G0-G3. D-A06 no LLM-drawn organic SVG art.
- **Not decided:** concept/direction, 3D/video style, fonts, palette, final nav, layout-diet approach, motion language.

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
- E2E: `npx playwright test <spec> --project=laptop --project=mobile --project=tablet --workers=4 --reporter=line`. Port 3100: stop any stale `next start` first. Env: `PLAYWRIGHT_BROWSERS_PATH=D:\dev\.cache\playwright`; the test server runs with `TRANSLATE_ENABLED=false`.
- Lighthouse: `npx lighthouse <url> --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile --chrome-flags="--headless=new" --output=json --output-path=<file>`. `node scripts/check-landing-budget.mjs` is informational until the Q pass.
- Quirks: never push Windows paths with backslashes through `node -e` string replaces or bash heredocs (they turn into tabs/newlines): use the Edit/Write tools; Git Bash mangles `/path` arguments to native programs (use `cygpath -m`); foreground `sleep` is blocked (use background tasks); `next build` and a test server fight over `.next`; after deleting routes run `rm -rf .next/types tsconfig.tsbuildinfo` before `tsc`.
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Skills to load
`unslop` (taste audit), `restonu-site-craft` (method), `gsap-*` for motion code, `motion-design`, `hyperframes*` (needs Node >= 22.19 + ffmpeg), `web-design-guidelines`. `immersive-web` = research only (its restrictions are lifted for the site). After P0.3: the five skills.

## Do not redo
v1 phone-mockup hero + saffron panel | demo/kitchen/login links | English copy | the M3 look on the site | RasoiDesk's nav pill, mascot, KOT/receipt/khata | LLM-drawn organic SVG | judging motion from one screenshot | one-shot whole-site builds | cutting creative scope for performance before the Q pass.
