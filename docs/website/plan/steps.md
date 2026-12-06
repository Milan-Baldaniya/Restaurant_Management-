# Plan status: the single source for step status (website v2)

Updated 2026-12-05 night (safe stop at the owner's request). The plan of record is `../PLAN.md` section 3 (29 steps and 4 gates) plus one step added after the owner's feedback (R6). **Progress: 14 of 30 steps fully done (B-leads is built and live; only the real WhatsApp/call numbers wait, D-22); about 15.7 counting partial work = about 53% by step count (R6 now done); about 32% by effort**, because the build (B) and the QA/performance/launch phase (Q) are the heavy part and have barely started. The public page `/` is still blank; two hidden test pages exist (`/lab/jelly`, `/lab/cta`, noindex, both deleted before launch).

How the effort number is made (an estimate, challenge it): phase weights P0 5, G0 2, L0 3, V 6, R 8, D 11, B 45, Q 20 (= 100); each phase counts the share of its steps done (partial work counted by its share). P0 100% = 5, G0 100% = 2, L0 100% = 3, V 77% = 4.6, R 90% = 7.2, D 38% = 4.2, B 14% = 6.3 (B0 partial 2.3 plus B-leads counted as 4 of B's 45 points), Q 0% = 0, total about 32.

| Phase | Step | What | Status | Evidence |
|---|---|---|---|---|
| P0 | P0.1 | docs skeleton, owner brief verbatim, resume file | done | `RESUME-HERE.md`, `00-owner-brief.md` |
| P0 | P0.2 | site rules + skill `restonu-site-craft` | done | `.agents/rules/design-site.md` |
| P0 | P0.3 | tools (ffmpeg, Node 22, five skills) | done | `research/third-party-skills.md` |
| G0 | G0 | taste gate: the owner rated 20 stills | **done** (gate passed) | `strategy/taste-rules.md` |
| L0 | L0 | layout split: site vs product | done, live | `research/l0-layout-spike.md`, D-A11 |
| V | V1 | study of the 8 video-style packs | done (its ranking overridden by G0) | `references/style-pack.md`, D-A10 |
| V | V2 | director's bible | done | `research/directors-bible.md` |
| V | V3 | three.js / film spike on the phone | partial: jelly lab (S1) done; film stage (S2) and Ting (S3) spikes not built | `/lab/jelly`, `design/interaction-lessons.md` |
| R | R1 | Frame Lab (video + live pages) | done | `scripts/framelab/` |
| R | R2 | Pinterest pins, skills reel, Dribbble clip, frame by frame | done, each page challenger-verified | `references/INDEX.md` |
| R | R3 | RasoiDesk | done (code level + live hover/click capture) | `references/rasoidesk*.md` |
| R | R4 | loved sites | done for Lime Duo, AirPods, Savor, Masque (GTA VI, Owner.com not captured) | `references/INDEX.md` |
| R | R5 | playbooks | partial: free AI tools, component libraries, Picture This, fonts (`research/fonts-2026-12.md`, fact-checked 13/6/2) done; motion taxonomy, story structures, Hinglish voice study, performance feasibility not written | `research/` |
| R | R6 | film emotion + character research (added: the owner said I had not studied this) | **done**, fact-checked (23 confirmed / 6 corrected / 3 UNVERIFIED) | `research/film-direction-v2-emotion.md` |
| D | D1 | self-questioning + premortem | done (draft v1) | `strategy/self-questioning.md` |
| D | D2 | Hinglish copy spine | **done: structure and lines approved by the owner** (D-17, D-21) | `design/copy-spine.md` |
| D | D3 | concepts, storyboards, ONE pick, phone spike | **done**: round 2, pick C9 "Counter saaf" + Table 7's three calls (D-A18), storyboard, spike S2 built (`/lab/counter`); G1 PASSED (D-24) | `strategy/concepts-round2.md`, `design/storyboard-counter-saaf.md` |
| D | D4 | design system, motion language, style bible, fonts, palette, nav | **done** (D-A19, D-A20 amendments) | `design/design-system-site.md`, `design/d4-amendments.md` |
| D | D5 | film script + hero asset prompts | **done** (46 assets, 23 shots, 22 + 3 prompts; nothing generated yet) | `design/film-script.md`, `assets/prompt-pack-n0.md` |
| D | D6 | step cards B0..Bn from the storyboard | skipped: the build followed the storyboard directly | |
| B | B0 | foundations (tokens, fonts, motion, haptics, tests) | **done**: tokens.css, next/font Imbue + Onest, the jelly kit, isolation test; GSAP not needed in v1 | `src/site/tokens.css`, `src/site/fonts.ts` |
| B | B1 | hero (the signature scene) | **built with the owner's real portrait (a06) + tent card (a12)**, parallax and tilt; the counter story uses real a11/a14 plates, the other props still stand-ins; G2 pending | `src/site/sections/Hero.tsx`, `src/site/story/` |
| B | B2 | shell: nav, footer, loader | **done**: real nav (five anchors, phone Menu sheet, WhatsApp + call-back in the bar, active link), order tracker (rail/dock/strip), skip link, Halka switch, footer; no loader on purpose (first paint) | `src/site/shell/` |
| B | B3.x | story chapters | **built** (S2-S4 as one scroll stage, S5 plans, S6 CTA); tuning pending real art | `src/site/story/`, `src/site/sections/` |
| B | B-rich | richness rounds (D-29 to D-34): nav, Features + hover fill, Screens (5 tabs incl. POS), Proof slips, contact band, ghost footer, smooth scroll, WhatsApp green, guide in 6 places, marks (awning, stamp, scribble, tent), POS claims | **built and pushed** (`53080c9`); specs 42/42 on mobile and laptop; desktop and phone reviewed, tablet and the scroll-driven pieces moving not yet; waits for his S24 look and the D-34 launch gate | `src/site/sections/`, `src/site/marks/`, `src/site/guide/` |
| B | B-leads | CTA + WhatsApp + call-back form + leads backend | **done, live; only the real numbers wait (D-22)**: buttons, dialog, `POST /api/leads`, table `platform_leads` + functions, weekly purge cron, `/platform/leads` inbox (Material 3), hidden `/lab/cta`; unit 15 + db 8 + e2e on laptop, mobile, tablet pass; NEW microcopy awaits the owner's nod | `design/cta-leads.md` |
| B | B-faq/legal | FAQ, privacy, AI-disclosure line | **built as drafts**: FAQ (9 Q&A), /privacy, AI caption, share card; every NEW string and the entity facts need the owner | `src/site/sections/`, `src/app/(site)/privacy` |
| B | B-assets | integrate the generated clips and stills | **stills done** (A01-A22, M01-M06); clips N1-N3 analysed (winner N3), production pack `assets/prompt-pack-n5.md` written; the owner makes the stills A25-A40 and the three face-led clips, then I integrate | `docs/website/assets/art-pipeline.md`, `references/n1-n4-results.md` |
| Q | Q1 | performance pass | not started | |
| Q | Q2 | QA: accessibility, device matrix, proofreading, slop audit | not started | |
| Q | Q3 | launch (indexable, share card, JSON-LD) | not started | |

Gates: **G0 passed**; G1 (Direction, after the D3 round-2 pick, storyboards and the phone spikes; the copy is already approved) next; G2 (hero on a real phone) and G3 (launch) pending.

Next steps in order: check the pages the three research Workflows wrote (R6, Flow analysis, fonts) -> D3 round 2 (an emotional protagonist in Look B, re-judged) -> visual storyboard of the pick from his own Flow stills + phone spikes S2/S3 -> G1 -> D4 (fonts, palette, nav, motion language) -> D5 (film script, prompts) -> D6 -> B1 hero (G2). Alongside: connect the real WhatsApp/call numbers last (D-22).
