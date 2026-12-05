# Style: stickman-3d-style

<!-- V1 style-pack study, 2026-12-05. Claims tagged UNVERIFIED were not verified; keep that tag when quoting. -->

**Status 2026-12-05.** Read in full: `D:\dev\3D-Styles-Pack\stickman-3d-style\ANTIGRAVITY_PROMPT.md`, the PDF `Stickman-3D-Style-Bible.pdf` (text of 17 pages, cover rendered) and all 21 stills (1080x1920). The two source Shorts were NOT watched (they are not in the pack), so every motion number below is the pack's own claim and stays UNVERIFIED against video. **Verdict: partial fit.** Hero ke liye nahi; "ek order ka safar" explainer aur chapter loops ke liye suit karta hai.

## The look in 4 lines (from the stills you viewed; name the files)
Viewed all 21 in `refs/`, `01_v1_character_bathroom` to `21_v2_street_payoff`.
1. Flat ink people: white round head, thick dark outline, jelly-bean body in one flat outfit colour with inked details, one-stroke stick legs, dot hands; identity from hair, hat and one prop (`01`, `04`, `14`, `18`).
2. Painted 3D dioramas with chunky bevels, mottled paint, flat cut-out cast shadows, and light that carries the mood: screen-lit control room (`03`), god-ray cell with an ink-cracked hole (`11`), gold vault (`13`), amber hole-glow at night (`16`), sunny street with leaves (`21`).
3. Explanations are objects in the set, not overlays: a TV replaying the previous shot (`04`), a phone in stick arms (`10`), a soil cut-away (`12`), CCTV and X-ray monitors with readable UI (`19`, `20`), a macro water blob (`08`).
4. One to three white words with a heavy black stroke sit at about y 1350 of 1920 (70 %) in every still ("the", "boils", "He can't spend"); no yellow emphasis word in the 21. `07` shows a glowing toilet and hose, not the fully "exploded" frame the PDF describes.

## Format and structure
- Target (ROLE, sec 2, 8, 10): vertical 1080x1920, 30 fps, 50-62 s MP4; dry close-mic VO, one caption word per spoken word, light pluck music, SFX on every event. Sources: Shorts of 61 s and 55 s (PDF cover). The pack has no loop, 16:9 or web case: web use is our extrapolation.
- 8 beats (sec 9): hook paradox 0-4 s, rule 4-10, skeptic quote 10-15, action 15-20, weird consequence 20-30, pivot "You see..." about 30, mechanism 30-50 (one visual per clause), button 50-60 (answers the hook, wide moving shot).
- One clause = one shot (sec 9): set, cast/pose/face, camera move, light preset, transition, SFX. Claimed mix (sec 7.2): 35 % medium, 20 % wide, 20 % insert/macro/in-world graphic, 10 % POV, 15 % reveal. Appendix A dates stills 11-13 at 0:01, 0:03, 0:04: three sets in 3 s.
- My count from Appendix B: 203 words in 61 s and 216 in 55 s = 3.3 and 3.9 words/s, faster than the prompt's own "145-170 words, 2.7 words/s" (sec 9).

## The grammar (measured numbers from the pack: pacing, shot lengths, camera moves, captions, colour, type) with section references
All are pack claims, UNVERIFIED against video, unless marked as my arithmetic.
- Pace (sec 7.3): average shot 1.6-2.2 s, max 3.5 s (sec 1 says 1.2-3 s), so about 25-39 shots a film (my arithmetic); 70 % plain cuts; dissolve 8-12 frames, whip pan 6, snap zoom 4, flash cut 2.
- Camera (sec 7.1): never static; push-in 3-8 % of distance with a 1-3 degree arc; handheld 0.3-0.8 degree; 28-35 mm wide, 40-50 mm medium, 85 mm+ macro; eye level or lower; face at 35-45 % from the top.
- Captions (sec 8): Poppins ExtraBold 74 px, 9 px black stroke, centre at 70 % height, pop 0.6 to 1.08 to 1.0 over 4 frames, yellow #ffd84a max 3 times, drawn after post.
- Colour and line (sec 3-6): ink #231a17, head #fbfbf9, ten outfit colours (orange #f28a2e first); each set one hue plus one accent, calmer than the people; nine lighting presets; outline 7 px at 1080 wide; 25-60 props a set; faces swap on key words and never hold past about 1.5 s (sec 3.5). Sign type is not specified (UNVERIFIED; stills show condensed bold caps, `04`, `20`).

## Pipeline and tech
- Pack: a three.js r160+ engine written by an AI coding agent (Antigravity/Gemini): pure `renderFrame(frameIndex)`, seeded PRNG, data-driven `film.json`, all procedural (Canvas2D paint), downloads banned (sec 2, 4.2, 13). No Seedance, Veo or Flow. It matches the owner's "cartoon + three.js" option (D-08) and D-A06. How the original Shorts were made: UNVERIFIED.
- Export (sec 2): Node + Puppeteer headless at 1080x1920, PNG per frame or pipe to ffmpeg, mux VO + SFX + music to H.264 High, yuv420p, CRF 16, AAC 192k. VO word timestamps come from "forced alignment or the TTS provider" (sec 10): no tool is named, and there is no SFX or music source.
- Keys and cost: no API key is named; Rs 0 on free software; owner time for approvals, Hinglish check, optional voice; 55-62 s = 1,650-1,860 frames (arithmetic). The pack holds no engine code and no film, so "it works" is unproven.

## What we can do with OUR toolbox
- Claude can code: engine, exporter, script, `film.json`, QA contact sheets (ffmpeg, then view the PNGs), probably WebAudio SFX and pluck music (quality UNVERIFIED).
- On this PC today: Chrome, ffmpeg (WinGet Links, not on the shell PATH), Playwright 1.65.1 + Chromium, `puppeteer-core` 24.43.1, so export needs no install. Missing: `three` in `node_modules` (an npm add; ask first, D-A09) and any alignment or TTS tool.
- Needs the owner: cast and Direction approval, Hinglish proofreading, a low-end phone, a voice if wanted. Flow, Gemini and ChatGPT are not needed (optional cast concept stills only); Veo/Omni would add AI tells and a visible watermark (`research/ai-media-tools-2026-12.md`). No paid tool is required.
- Limits: 3.0 GB free of 16 GB when I checked (about 0.8 GB earlier per RESUME-HERE); NVIDIA MX550 (WMI: 2 GB) + Iris Xe; render speed and headless GPU use UNVERIFIED (not benchmarked). Heavy part: the post chain (SSAO, bloom, DoF, god rays) and 2048 paint textures (16 MiB each, about 21 with mips, about 5 at 1024). Plan: 720x1280, 1024 textures, chunked renders.

## Fit for the Restonu website
- Not the site's identity and not a 60 s Shorts story. Best: a 20-30 s muted 9:16 "ek order ka safar" (Scan, Order, Kitchen, Serve, Bill: the order-tracker steps in RESUME-HERE) where the beats map cleanly and in-world screens (`04`, `10`, `19`, `20`) carry the QR menu and the kitchen screen; plus 4-8 s chapter loops. A hero loop is possible as one scene (8-10 s table diorama, order chit flying to the kitchen), echoing the persistent object of Pins A and C.
- Embed: (1) pre-rendered H.264 MP4 + poster, lazy, muted, Hinglish captions and signs as DOM text timed from `film.json` words; (2) scroll-scrubbed frame sequence only for a short move (a decoded 540x960 frame is about 2 MB, so 90 frames is about 180 MB); (3) live three.js on scroll works in principle because `renderFrame(t)` is pure, but needs a stripped lite tier (Q pass): the full chain is too heavy for low-end Android.
- Loops: 0.4 Hz breathing is 3.2 cycles in 8 s (a visible loop point), so use 7.5 or 10 s, a closed camera path and no end stamp (sec 12).
- Premium vs template: light, sets and in-world screens feel crafted; word-by-word captions, comic faces and the "you see..." trivia arc read as YouTube Shorts. Keep the world, drop the Shorts devices.
- Copycat: the look is specified from two real Shorts; sec 12 protects cast, signs and stories, not silhouette, captions or camera grammar; the channel is not named (UNVERIFIED). Use an own cast in Restonu orange #F7761A, Indian sets and another caption style (not legal advice). Mobile cost: video low, frame sequence medium, live high.
- Steal even if we pick another pack: pure `renderFrame(t)` + `film.json` (scroll-scrub and export from one source), in-world UI screens, `followObject` and `screenReveal` transitions.

## Scores 1-5 with one-line reasons (5 = best or cheapest)
| Criterion | Score | Reason |
|---|---|---|
| Uniqueness | 3 | Common Shorts genre and a look lifted from two Shorts; but rare on a SaaS site and ownable with own cast |
| Story fit (QR restaurant) | 4 | Mechanism arc and in-world screens map to scan, kitchen screen, order journey |
| Feasibility with our toolbox | 3 | All code, nothing paid, tools present; but spec only, high fidelity bar, 3 GB free RAM, no Hinglish VO path |
| Looks hand-made, not AI-slop | 4 | Ink line, paint dabs, readable in-world text, no generative video; risk is a flat tech-demo look |
| Web delivery cost | 3 | Pre-rendered loops cheap; live chain heavy; frame sequences memory-hungry |
| Premium feel | 3 | Rich light and sets, but Shorts captions and the trivia arc feel like a template |

Average 3.3 (20 / 6).

## Risks and open questions for the owner
1. Fidelity gap: can procedural code reach `12`, `13`, `20`? Run a one-day spike first (one set, one character, one preset, one still next to its reference; sec 14 steps 2-4, D-A05).
2. Taste: comic cartoon (this) or editorial premium (ROSSO)? Put 3 stills on the G0 board.
3. Voice: muted with hand-timed Hinglish captions, or his own recording? No alignment tool is installed.
4. Watch the two Shorts with `scripts/framelab/framelab.mjs` (needs the MP4s; I downloaded nothing) to confirm shot length, camera and cut ratio.
5. The pack is 9:16 only (sec 7.1 framing rules are tuned to it): a desktop or 16:9 reframe is open.
6. Hooks must not invent proof or features (RESUME-HERE: no uplift %, no online UPI).

## Evidence (doc sections, ref file names viewed) and UNVERIFIED items
**Evidence.** `ANTIGRAVITY_PROMPT.md` ROLE and sec 0-15 (all read); PDF cover, Appendix A (timestamps) and Appendix B (transcripts, my word count); stills viewed: all 21, `01_v1_character_bathroom.jpg` to `21_v2_street_payoff.jpg`; PDF cover thumbnails (stills 01 and 11, no channel branding); machine checks today (Test-Path, WMI RAM and GPU, `node_modules` listing); `RESUME-HERE.md`, `01-decisions.md`, `pins-frame-analysis.md`, `research/ai-media-tools-2026-12.md`. Source Shorts (`NpRAk-5VKlo`, `7dGWuCeZ8Ic`) not opened.

**UNVERIFIED.** All motion and timing claims against the Shorts (shot length, 70 % cuts, camera, loudness); the shot-size mix (the 21 stills are curated examples, not a sample); who made the Shorts and how; that our engine can reach the stills' fidelity; render speed and GPU use here; web file sizes (nothing encoded); Hinglish VO and alignment; any legal view of style similarity; whether the Antigravity prompt (three r160+) ports to our r186 plan (D-A03); PDF pages 2-17 layout (text layer only).
