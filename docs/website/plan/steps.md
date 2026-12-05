# Plan status: the single source for step status (website v2)

Updated 2026-12-05 evening. The plan of record is `../PLAN.md` section 3 (29 steps and 4 gates) plus one step added after the owner's feedback (R6). **Progress: 13 of 30 steps fully done; about 14.7 counting partial work = about 49% by step count; about 27% by effort**, because the build (B) and the QA/performance/launch phase (Q) are the heavy part and have barely started. The public page `/` is still blank; two hidden test pages exist (`/lab/jelly`, noindex).

How the effort number is made (an estimate, challenge it): phase weights P0 5, G0 2, L0 3, V 6, R 8, D 11, B 45, Q 20 (= 100); each phase counts the share of its steps done (partial work counted by its share). P0 100% = 5, G0 100% = 2, L0 100% = 3, V 77% = 4.6, R 90% = 7.2, D 38% = 4.2, B 5% = 2.3, Q 0% = 0, total 28.3.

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
| R | R5 | playbooks | partial: free AI tools, component libraries, Picture This done; fonts research running; motion taxonomy, story structures, Hinglish voice study, performance feasibility not written | `research/` |
| R | R6 | film emotion + character research (added: the owner said I had not studied this) | running: emotional storytelling craft, emotion and consistency in AI video, ink-over-lit-set technique, restaurant-owner emotional truths | `research/film-direction-v2-emotion.md` (pending) |
| D | D1 | self-questioning + premortem | done (draft v1) | `strategy/self-questioning.md` |
| D | D2 | Hinglish copy spine | **done: structure and lines approved by the owner** (D-17, D-21) | `design/copy-spine.md` |
| D | D3 | concepts, storyboards, ONE pick, phone spike | partial: round 1 (6 concepts + 4 judges) done but its pick (Ruka Rush, faceless cast) is withdrawn (D-20, D-A16); round 2 with an emotional protagonist, storyboards, spikes, G1 pending | `strategy/concepts.md` |
| D | D4 | design system, motion language, style bible, fonts, palette, nav | not started (the jelly numbers are decided) | |
| D | D5 | film script + hero asset prompts | not started (the Flow calibration files exist; analysis running) | `assets/flow-calibration-test.md` |
| D | D6 | step cards B0..Bn from the storyboard | not started | |
| B | B0 | foundations (tokens, fonts, GSAP, three island, `<Tap>`, tests) | partial: layout split, jelly motion kit, haptics reuse, isolation test; fonts, tokens, GSAP, three, Frame QA not done | `src/site/motion/` |
| B | B1 | hero (the signature scene) | not started (needs G1) | |
| B | B2 | shell: nav, footer, loader | not started | |
| B | B3.x | story chapters | not started | |
| B | B-leads | CTA + WhatsApp + call-back form + leads backend | not started (needs the WhatsApp/call numbers) | |
| B | B-faq/legal | FAQ, privacy, AI-disclosure line | not started | |
| B | B-assets | integrate the generated clips and stills | not started | |
| Q | Q1 | performance pass | not started | |
| Q | Q2 | QA: accessibility, device matrix, proofreading, slop audit | not started | |
| Q | Q3 | launch (indexable, share card, JSON-LD) | not started | |

Gates: **G0 passed**; G1 (Direction, after copy approval + storyboards + spike) next; G2 (hero on a real phone) and G3 (launch) pending.

Next steps in order: the owner approves the copy lines -> visual storyboard of the pick from his own Flow stills + the phone spikes -> G1 -> D4 (fonts, palette, nav, motion language) -> D5 (film script, prompts) -> D6 -> B1 hero (G2).
