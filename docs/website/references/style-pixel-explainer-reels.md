# Style: pixel-explainer-reels

Pack "Slow-Mo Pixel Machine": one prompt file + 28 JPG stills; no video, no code, no music. Read 2026-12-05 at still level only, so motion/timing numbers are pack claims (P) unless I checked them (V). `NN` = `refs/NN_*.jpg`; `sec` = section of `PIXEL_EXPLAINER_PROMPT.md`.

## The look in 4 lines (from the stills you viewed; name the files)
1. Real 3D rendered tiny, upscaled with hard pixels: all 28 stills are 1080x1920 and 75-88% of their edge energy sits on the 4 px block boundary (25% = no grid), HUD text included: `01_r1_drill_hook_title`, `17_r2_car_one_roar`, `28_r4_radial_still_flying`.
2. Toy-bright cel shading, Bayer dither, 1 px dark outlines, glass x-ray casings: `03_r1_drill_ch1_magnets_labels` (N/S magnets, coils), `04_r1_drill_ch2_gears_exploded`, `07_r1_drill_xray_battery`.
3. Two skins: WORKSHOP (navy, yellow/red, cream hazard-stripe plates, green LCD: `01`, `05_r1_drill_ch3_clutch_numbers`, `18_r3_toothbrush_hook_title`) and SYNTHWAVE (dithered sunset turning indigo, black-box titles, cyan HUD: `11_r2_car_hook_title`, `13_r2_car_4stroke_squeeze`, `24_r4_radial_hook_propeller`, `26_r4_radial_firing_order`).
4. The UI is half the look: speed badge, meter, counter, leader-line labels, chips, "x2 FASTER!" + ring arc (`23_r3_toothbrush_x2_faster_gauge`), REAL SPEED stamp (`09_r1_drill_real_speed_stamp`), an end sign already visible at the hook (`01` vs `10_r1_drill_follow_card`). Soft edges appear only in effects (blur, glow, flash: `17`, `24`, `28`, `09`); `28`, `09`, `24` also score lowest on the grid test.

## Format and structure (length, VO/captions/music, beat structure, what each shot is)
- 9:16, 1080x1920, 60 fps, 22-32 s (12-16 bars); music only (115-130 BPM), no voice-over, no subtitles; text = ALL-CAPS pixel plates (sec 0, 6, 7, 11).
- Beats (sec 2.2): hook at REAL SPEED -> "TOO FAST TO SEE" dive (badge slows every beat) -> chapters of ~2 bars (question title, one part cut away/x-rayed/exploded, one label per beat, answer line) -> ALL TOGETHER -> payoff fact -> "x2 FASTER!" ramp -> flash + REAL SPEED -> stat line -> loop (last frame = frame 0).
- A shot is a camera move in one continuous 3D world, 1-6 hard cuts per reel (sec 2.1, 5); something changes every beat (sec 2.2). V: `07` is chapter 5 after ALL TOGETHER (`06` 8x, `07` 4x), so the sec 2.2 table is a template, not the exact order.

## The grammar (measured numbers from the pack: pacing, shot lengths, camera moves, captions, colour, type) with section references
- Pixel: 270x480 internal, 4x nearest to 1080x1920, UI on the same grid, 60 fps (sec 3.1). V: size + grid.
- Pacing P (sec 2.1): 117.5 / 129.2 BPM (its own x2 timestamps imply ~120: read +-2%); 22.4-32.0 s; dive = 8 badge states in ~4 s, one per beat (2x ... 32x, 128x, 1024x SLOW); chapters ~2 bars on downbeats; "x2 FASTER!" at chapter starts, then every 2 beats in the final ramp. V: `03`-`07` show 1024x, 128x, 32x, 8x, 4x.
- HUD maths is code-exact (counter = real / slow) V: 15360/1024 = 15 (`03`), /128 = 120 (`04`), /4 = 3840 (`07`); 5400/168 = 32.1 (`13`); 7680/min = 128/s (`18`); one rounding slip in `27`.
- Camera P (sec 5): beat-quantised easeInOutCubic, 1-2 beats per move, drift 2-4 deg/bar, hero part 50-70% of width, top 18% + bottom 15% clear for Instagram UI.
- Captions P (sec 4.2-4.4, 6): hook 4-6 words, stat <= 7 words with a real number, chapter = 2-4 word question, max 2 boxes, type-on ~40 chars/s, one label pop per beat.
- Colour/type: navy #09112d, yellow #fcc121, red #c45244, cream #fef5dd; synthwave indigo #0a0617-#312353 (sec 3.6) P; pixel serif (workshop) / sans (synthwave) caps, no font named. My count: 90% of 4x4 blocks sit in 19-83 colour bins (`01` 83, `11` 39), so "24-32 colours" (sec 3.2) looks like 40-80 tones in workshop (UNVERIFIED, JPEG).

## Pipeline and tech (what produces it: three.js deterministic renderer? Seedance/Veo? assets downloaded or procedural? export path; which tools/keys are needed; what it would cost the owner)
- Sec 8: deterministic three.js in headless Chromium, `renderFrame(n)` pure; 270x480 target -> toon bands -> outline -> Bayer + palette snap -> UI -> 4x nearest -> PNG -> ffmpeg (`libx264 -crf 16 -pix_fmt yuv420p -r 60`). One `machineTime += dt * speedFactor` drives all parts. No Veo/Seedance/Flow, no generative video; every machine modelled in code (sec 9).
- No API keys. Written as a Gemini "Task" prompt ("Gemini 4 Neon" UNVERIFIED); wants librosa (Python) and a user track >= 35 s, or a plain 120 BPM grid (sec 1).
- Owner cost: Rs 0 in credits; a licensed track only if sound is wanted. Real cost = agent time: the pack ships no engine.

## What we can do with OUR toolbox (honest: what Claude can code, what needs the owner's Flow/Gemini/ChatGPT, what needs paid tools we do not have, RAM/GPU limits)
- Claude can code all of it on plain three.js r186 (D-A03; recipe sec 3, 8): toon + outline + Bayer/palette pass at 270x480, bitmap-font HUD with labels tracked from 3D anchors, beat timeline, Playwright/Chrome capture, ffmpeg, contact sheets, my 4 px grid check as QA. Hard-surface props (QR tent, phone, bell, kitchen screen) are easy; the refs are machines plus simple context props (teeth `18`, chocolate `23`) with no character acting, so skip people.
- Owner: taste go/no-go (G0), optional music, a low-end Android. Flow/Gemini/ChatGPT not needed; no paid tool missing (no Blender).
- Limits: target is 129,600 px (16x fewer than 1080p). This PC: 16 GB, 3.1 GB free now (RESUME-HERE: ~0.8 GB at times), MX550 + Iris Xe, ffmpeg 9.1, Chrome, Playwright chromium present. Capture 270x480, upscale in ffmpeg (`scale=1080:1920:flags=neighbor`). Render speed UNVERIFIED.
- Gap: modelling to the polish of `04`/`20`/`26` is the real work; thin toon boxes look like programmer art.

## Fit for the Restonu website (a hero film? chapter scenes? loops? an explainer "how a QR order travels"? how it would be embedded: mp4/WebM loop, canvas frame-sequence scrubbed by scroll, or live three.js bound to scroll; will it feel premium or like a YouTube Shorts template; copycat risk of the original channel's look; mobile cost)
- Use: ek scroll section, "QR order ka safar", chapters = the order-tracker nav (Scan, Order, Kitchen, Serve, Bill); the stroke chips (sec 4.5, `13`) are that nav, the meter is scroll progress, beats can be haptic ticks. Hero film: no. Loops: yes (6-10 s, seamless by design, sec 2.2). Not the whole-site look: a 9:16 Instagram-safe scene (sec 5) on a landscape page becomes a phone-mockup strip, the v1 hero pattern on the do-not-redo list (RESUME-HERE).
- Embed: mp4/WebM loop = simple, re-encode <= 540x960 / 30 fps, pause control past 5 s (design-site.md). Frame sequence by scroll = exact scrub, weight UNVERIFIED. Best: live three.js at 270x480 bound to scroll (lazy island, zero asset bytes, any aspect, DOM captions) plus a baked poster/mp4 from the same `renderFrame(t)`. `three` is not in package.json yet.
- Premium? As-is a Shorts template (hazard plates, LCD, "x2 FASTER!", follow sign: `01`, `10`, `23`). In #F7761A + deep ink, own HUD, slower pace, it can read as an arcade diorama. Avoid synthwave purple (slop tell 1), paper KOT/receipt props (RasoiDesk objects), text on rotated 3D plates (garbled in `15`).
- Copycat: "@ENGINEEREDWITHIN1" is baked into `01`-`10`, `18`-`23` and engine plates `12`-`17`; the devices are one creator's brand. Keep the grammar, invent the skin (sec 9).
- Mobile: live cheap, video moderate; the full-frame flash (sec 4.6) needs a limit + reduced-motion path. The hook number must be measured on our app, never invented (design-site.md).

## Scores 1-5 with one-line reasons: Uniqueness | Story fit (QR restaurant) | Feasibility with our toolbox | Looks hand-made not AI-slop | Web delivery cost | Premium feel
| Criterion | Score | Why |
|---|---|---|
| Uniqueness | 4 | Rare in restaurant SaaS (UNVERIFIED, no survey); but one channel's formula. |
| Story fit (QR restaurant) | 4 | Order journey = 5-part machine; it is a "how", not a "why". |
| Feasibility with our toolbox | 4 | Code-only, tiny target; but no engine in the pack, polish is work. |
| Looks hand-made not AI-slop | 4 | Grid, palette, HUD maths code-exact (my checks); thin models would spoil it. |
| Web delivery cost | 4 | Live 270x480, zero assets; the 1080p60 mp4 is not web-ready. |
| Premium feel | 2 | Reads as Shorts/arcade template; 3 after a re-skin at best. |

Average 3.67.

## Risks and open questions for the owner
1. Is retro pixel/arcade "premium" for Restonu? Rate `01`, `11`, `24` on the G0 board.
2. One pixel section in a non-pixel site can feel bolted on; OK?
3. OK to drop the channel's hazard plates/LCD for our orange and own HUD?
4. Asli, measurable speed number kaun sa (tap to kitchen screen)? No invented proof.
5. Sound opt-in or silent? Beats lose punch without music.
6. Effort: engine from scratch, ~1,350-1,920 frames per reel; kill criterion: drop if the first pass is not near `04`/`20` polish.
7. Never commit the pack's stills (third-party, `_*/` is ignored).

## Evidence (doc sections, ref file names viewed) and UNVERIFIED items
- Read fully: `PIXEL_EXPLAINER_PROMPT.md` (sec 0-12); folder = it + `refs/` (28 JPG). Viewed all 28 stills: `01`-`28` (drill 01-10, car 11-17, toothbrush 18-23, radial 24-28).
- My checks (throwaway read-only scripts in the session scratchpad): all 28 are 1080x1920; neighbour-pixel colour change on x mod 4 = 0 is 75-88% horizontal, 76-87% vertical; colour bins; HUD arithmetic. Project facts: RESUME-HERE.md, 01-decisions.md, design-site.md, INDEX.md; machine facts: RAM/GPU query, `ffmpeg -version`.
- UNVERIFIED: all motion/timing/audio claims (never watched the reels; no video in the pack); true palette; how the original was made; "Gemini 4 Neon"; render time here; web file sizes, three.js size; pixel-font availability; niche rarity; owner taste. If shortlisted: read the 4 reels with Frame Lab first (D-10).
