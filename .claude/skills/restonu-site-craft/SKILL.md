---
name: restonu-site-craft
description: How to design and build Restonu's public website (`/`) like a professional studio: research first, docs after every step, small reviewed steps, a unique Hinglish story-led site with heavy motion, 3D/film/Lottie/video, haptics and AI-media prompts that do not look like slop. Use for anything about the home page, marketing visuals, scrollytelling/parallax, hero scenes, film or 3D scripts, Lottie, AI image/video prompts, Hinglish copy, or the website docs. Load `docs/website/RESUME-HERE.md` first.
---

# Restonu site craft (website v2)

The first home page was rejected as AI slop (phone-mockup hero, no creativity, no animation or haptics, English, demo links). This skill is the working method for the rebuild. Rules: `.agents/rules/design-site.md`. State: `docs/website/RESUME-HERE.md`. Plan: `docs/website/PLAN.md`. Owner's words: `docs/website/00-owner-brief.md`.

## 0. Before anything

1. Read `docs/website/RESUME-HERE.md`; compare its stamped SHA with `git log -1`; read the last 3 entries of `02-progress-log.md` if behind.
2. Do the **one next action** it names. Do not start a second step. Never build the whole site in one go.
3. Obey the non-negotiables there (no product links, Hinglish, no invented claims, not RasoiDesk, not v1, evidence for every claim).

## 1. The loop for every step

research or design the step in docs first -> build the smallest slice -> verify (typecheck, lint, build, tests, screenshots, **frame sheets for motion**) -> audit (10 slop tells + a11y) -> **update docs** (step card status, RESUME-HERE, progress log, decisions; `npm run docs:check`) -> secret scan -> commit + push -> Hinglish report ("S24 par ye dekho"). Fan out to Workflows for research, concept judging and audits; keep builder and verifier separate.

## 2. What "professional" means here (checks, not vibes)

- One big idea in one sentence; **swap test**; a signature (visual device + interaction + motion style with two named easings).
- Story beats, not a feature list: Hook, Old way, New rule, Mechanism, Proof (true only), Payoff, Action; headline 3-8 words, body <= 24 words; features become chapters of one journey.
- Motion has a director: one thing moves at a time, holds around text, scroll pacing and a page-length cap; transform/opacity only; native scroll; physical easing baked into keyframes or `linear()`.
- Typography is a system: one distinctive display face used decisively + one reading face, weight extremes; never Inter/Roboto/Open Sans/Lato/system as the voice; test type on the real Hinglish lines at 360 px.
- Real material: original 3D (three.js), AI stills with cleanup, licensed assets; ugly grey boxes for placeholders (zero at launch).
- Awwwards rubric as the audit frame: Design 40, Usability 30, Creativity 20, Content 10 (placeholders and speed-killing effects lose points).
- The owner's taste is the bar (`docs/website/strategy/taste-rules.md`): perceived craft (texture, focus, layout, grid), one hero object travelling through the sections, hold-move-hold, restraint. Loved: Apple AirPods Pro, Savor, Masque, Lime Duo. Hated: RasoiDesk's hero, Hungry Tiger, Dishoom, CRED, flat-ink characters in a painted 3D world, pixel-art HUD.

## 2b. Acceptance tests for every section and every moving thing

Method taken from the Picture This review (ideas only; its code and licence are NOT used: `docs/website/research/picture-this-review.md` section 9).
1. **Two-sentence test:** "This shows ___. Without it the visitor would not know ___, or would be slower to see ___." No honest second sentence means cut it.
2. **Plain-version parity:** a visual or interactive section has a plain twin (text and a normal control); both reach the same facts in the same number of taps; assert it with Playwright.
3. **One big object per section**, large on a phone; the thing the visitor came for (WhatsApp, call) is never demoted by a visual.
4. **Show a change as a different kind of thing** (parts added or replaced), not only a bigger or smaller one; every in-between state of a scrubbed object must draw cleanly (check p = 0, .25, .5, .75, 1).
5. **Tight crops with a cut edge**; no whole-room wide shots on a phone; no coach-marks ("tap here"): if it needs instructions, the design is wrong.
6. **Real colours for real things; brand orange only on what matters.**
7. **A11y inside art:** `role="img"` plus a label that mirrors state, targets >= 40 px, nothing in front of a tap target, reduced motion honoured; kill stale animation loops when input repeats (one loop reading live state, or a run token).
8. **Honest hand-back for every build step:** three plain sentences (what it is; what was checked; what is weak). Never round "looks about right" up to "done".

## 3. Hinglish voice (starting rules, refine in the copy bible)

Warmth in Hinglish (headlines, microcopy), specs/prices/legal/product nouns in English (QR, GST, UPI, KOT-style terms as the owner uses them). Headlines 4-9 words, two beats. Respectful **aap** and -iye imperatives, never tum; doubled long vowels (hisaab, sawaal, jawaab, poochiye), "pura", "mein", seedhe/pakki/kadam; switch language at phrase boundaries, not mid-word; no SMS-speak, no emoji, no exclamation spam. Object-based humour from the restaurant world, honest numbers. **Banned:** seamless, next level, hassle-free, "ab X hoga smart", em-dash confetti, "Your data stays yours"-style SaaS filler.

## 4. Media pipeline (owner tools: Google AI Pro + ChatGPT Plus only; no real shoot)

Ladder: original code/3D (three.js, HyperFrames, SVG for geometry) > AI stills (Nano Banana in Flow) and 8-s clips (Omni 1.2 / Veo 3.1 Lite) > ChatGPT Images (stills/GIF; no video) > licensed stock/Lottie/CC0. Film work follows a **beat-sheet script** (time | VO | picture, frame by frame | on-screen text | captions | SFX), clips <= 8 s, shot-director camera language, one byte-identical style preamble in every prompt, a real/approved still as the video's first frame, text overlaid in HTML, crop-safe for the visible watermark, register provider/model/prompt/seed/rights. Details: `docs/website/research/ai-media-tools-2026-12.md`. Video references are read **frame by frame** (Watch + REA Video skills, ffmpeg, Frame Lab), never from a thumbnail.

## 5. Tools and tech (details in PLAN.md section 8)

GSAP (+ScrollTrigger, SplitText; `useGSAP`, client-only, lazy) and CSS scroll-driven animation; plain three.js r186 via dynamic import (R3F 9 needs React 19); Lottie via lottie-web/dotLottie or the LottieFiles Creator MCP; canvas WebP sequences for scrubbed scenes; haptics through `src/lib/haptics.ts`. Performance is a later pass (Q), but keep modules lazy and a no-JS + reduced-motion path from the start.

## 6. Files

`docs/website/`: `RESUME-HERE.md`, `PLAN.md`, `00-owner-brief.md`, `01-decisions.md`, `02-progress-log.md`, `references/` (INDEX + per-reference pages), `research/`, `strategy/`, `design/`, `assets/`, `plan/steps.md`. Third-party screenshots/frames/videos live only in git-ignored `docs/website/references/_*/`.
