# Style: mascot-explainer-reels

> **Seedha verdict:** not the style for `/`. It is one creator's Reels signature; its identity piece, a 40+ pose mascot, is the one asset we cannot make honestly (D-A06) and RasoiDesk already owns a mascot in our niche; and it paces like a Short (a cut every ~1.2 s, ~210 wpm). Steal at most ONE mechanic (D-A05): the **build-up scene**, for one 20-35 s "QR order ka safar" chapter. The full format fits Instagram/WhatsApp reels, later.
>
> Read 2026-12-05: doc in full, 34 of 57 stills viewed (4 zoomed). The pack has no video, so no ms timing was re-measured.

## The look in 4 lines (from the stills I viewed)

1. **Stage:** pure black (`17`, `22`, `29`, `35`) or near-black with a faint grid (`05`, `14`); R4 uses a dusk aerial world, violet to orange (`39`, `47`, `53`).
2. **Caption:** top fifth, line 1 at y≈360, line 2 at ≈440 (`10`, `12`, `56`); spoken words grey, current word white bold, one key word in a blue box with two round handles (`05`, `17`, `24`, `48`).
3. **Mascot:** one Memoji-style vector boy (red tee, green goggles), chest-cropped in the bottom third, acting each line with a prop (`17` card, `20` RAM stick, `24` folder, `36` controller); in a swap two whole poses ghost through each other (`14`).
4. **Middle:** clean objects, hairline labels, a tiny grey source line (`01`, `22`, `27`, `35`): desk-and-drawer analogy (`22`, `24`), colour-coded mono name (`29`), cyan spec cards (`35`); R1's 3D thumb is a soft smear (`01`, `03`); R4 adds gold 3D numbers, a neon "?", a robot crowd (`47`, `48`, `52`).

## Format and structure

- **Size and sound:** 1080x1920 (all 57 stills checked), 30 fps (R4 60), 65.3-115.1 s, 225-387 words; VO-led at ~3.4-3.6 words/s, music 7-11 dB under the voice, an SFX on every visual event; captions carry the script (header, §0.7, §2, §7). Subjects: tech explainers only (keyboard, RAM, CPU, a factory).
- **Beats (§1.2):** HOOK 0-7% > QUESTION ~7% > TWIST ~10% > SCENARIO 15-25% > ANALOGY 15-20% > NUMBERS+PROOF 15-20% > BONUS 5-10% > REFRAME ~5% > CTA 2-4 s naming a person or an A/B choice (§0.9). Sentences 4-14 words, second person.
- **Each shot** is one of 23 visual codes (UI_MOCK, ANALOGY_OBJECT, SPEC_CARDS, WORLD, CTA_UI ...; §3); one scene builds for 8-25 s while an element is added, lit or dimmed every ~1.2-1.5 s.

## The grammar (measured numbers, section references)

Pack numbers are the pack author's; "mine" = my check on the stills or my arithmetic.

| What | Value | Where |
|---|---|---|
| Zones | caption y≈300-420 (16-22%); stage y≈430-1350 (22-70%); mascot head-top ≈1400 (73%) to the edge. Mine, by eye: head right of centre in 16 of 19 R1-R3 stills with a mascot, centred in R4; `14` sits ≈300 px left of usual (§4.1: ±40 px) | §0.1, §4.1 |
| Mascot | swap every 1.33 / 0.85 / 1.28 s in R1-R3 (59 / 77 / 90 swaps; mine: duration / swaps, so a per-reel mean, not a min-max); 2-3 frame dissolve (median 3); 40+ poses, ~10 props; hold ≤ 2.5 s | §0.2, §4 |
| Visuals | change every 1.19 / 1.21 / 1.51 s (≈66 / 54 / 76 per reel, mine); new scene every 8-25 s; caption page 0.6-1.8 s | §0.3, §6 |
| Captions, type | rounded sans (Figtree / Outfit / Plus Jakarta), cap height ≈42 px, ≤2 lines, 2-6 words; spoken #6E6E6E, current #FFFFFF bold, unspoken hidden; box #3D77D1, 1.5-2 px, 16 px handles, drawn on in ~4 frames; mono for names and data (`29`, `37`). Mine: box caught mid-draw (`19`, `21`, `27`, `39`, `47`) and a blurred current word resolving (`26`, `36`, zoomed), which §2 omits | §2 |
| Colour | #000000 or #101010 plus a 1-px grid; accents gold #E9B23A, blue #3D77D1; dusk #2A2F5E > #6B4A7A > #E39A6B; bloom threshold 0.8 | §0.6, §5 |
| Motion, camera | pop-in 0 > 1.06 > 1 in ~8 frames; slides 20-40 px; rotation ≤10°/s; short pushes only (R4 "slow drift": mine, the factory sits at the same spot in `47`, `48`, `53`, `56`); active element glows, rest dims to ~35% | §3 |
| Contrast (mine) | #6E6E6E on #000 = 4.12:1 (large text only); on dusk violet 1.43:1, so spoken words vanish in `39`, `40`, `41` | WCAG |

## Pipeline and tech

- **The pack's recipe:** plain three.js driven by `film.json` (scenes > beats > visuals, captions, poses timed to words), deterministic `renderFrame(i)`, `tools/export.mjs` = Puppeteer > PNG frames > ffmpeg (`libx264 -crf 17`, AAC 192k) (§3, §8). No Seedance, Veo or other video model. The originals' real tool is never named (§0.10, §11), so "it is three.js" is the recipe, not the reels: UNVERIFIED.
- **Assets, mixed:** downloaded GLB products, HDRIs, textures (Sketchfab, Poly Pizza, Poly Haven, ambientCG); procedural UI, labels, analogy objects, captions; mascot = SVG part rig (recommended), PNG atlas or toon-3D bust (§4.3). Voice, word timestamps (faster-whisper or TTS alignment), music, SFX are not supplied (§7, §8).
- **Keys and cost:** no key named, no new paid tool. The owner pays in time: character sheet plus ~20-50 pose stills (inside the Flow image caps in `research/ai-media-tools-2026-12.md`), a voice, review rounds. A paid illustrator is the only route to truly hand-drawn poses; no price quoted (UNVERIFIED).

## What we can do with OUR toolbox

- **Claude can code:** DOM captions (grey/white, box, handles); UI_MOCK, LAYER_STACK, SPEC_CARDS, DECODE_TEXT, TIMELINE, CTA_UI; geometry-native analogy objects (table, QR tent, kitchen pass) in plain three.js r186 (D-A03); the `film.json` scheduler; export via HyperFrames or Playwright + ffmpeg (FFmpeg and portable Node paths checked; HyperFrames doctor passes per `RESUME-HERE.md`).
- **Claude cannot do well:** the mascot (D-A06 and `design-site.md` ban LLM-drawn organic SVG, and `14` shows whole-pose art, not a part rig); skin-SSS macro thumbs (the original `01`, `03` are soft); real-product PBR; the R4 world and 3D city (`41`, `52`).
- **Needs the owner's tools:** mascot sheet and poses via Nano Banana / ChatGPT Images (hands and props are the known AI weak spot; Gemini's watermark must be cropped, never inpainted); any 8-s clip (Veo/Omni do 9:16). Hinglish VO is unsolved: Flow native audio is documented as English.
- **Missing or paid:** Blender, a rigger or illustrator, licensed music, faster-whisper (not installed per `RESUME-HERE.md`).
- **Machine (queried today):** i5-1235U, 15.7 GB RAM but ~3.0 GB free, NVIDIA MX550 2 GB + Iris Xe. 90 s at 30 fps = 2,700 frames (R3 3,453), so renders are overnight batches; run a 10-s timing spike first (speed UNVERIFIED).

## Fit for the Restonu website

- **Good, keep:** one accumulating scene, light not arrows, a tiny honest source line (suits "no invented proof"), deterministic `renderFrame(t)` driven by time or scroll.
- **Hero film or loop: no.** 65-115 s, ~210 wpm, VO-led 9:16 reads as a Reels template, is not loop-native, and a vertical film on desktop looks like the rejected phone-mockup hero.
- **Chapter scene: yes, one, no mascot.** "QR order ka safar" (Scan, Order, Kitchen, Serve, Bill) as one scene with hairline labels and DOM captions that carry the line (can play muted); script order hook > sawaal > twist; no selection box, flying cash or emoji.
- **Embedding:** a narrated cut = time-based `<video>` (H.264 + WebM, poster, pause, transcript, opt-in sound), never scroll-scrubbed (VO is time-based; 2,700 frames). A silent chapter can be live three.js/DOM bound to scroll; only MACRO_3D and PRODUCT_RENDER need heavy PBR (§5).
- **Mobile cost:** 90 s at 1.5 Mbps ≈ 16.9 MB, 30 s ≈ 5.6 MB (arithmetic; the crf-17 master is larger, UNVERIFIED); low-end Android untested (Q pass, D-07).
- **Feel and copycat risk:** Shorts template (cuts every 1.2-1.5 s, SFX on every event, cash and emoji gags in `47`, `57`). Medium-high copycat risk: mascot bust plus selection-box karaoke on black is one creator's signature (header), RasoiDesk already has a mascot (`design-site.md` "Do not"), and §2 suggests Outfit, which RasoiDesk uses. Swap test fails.

## Scores 1-5 (5 = best; for delivery cost 5 = lightest)

| Criterion | Score | One-line reason |
|---|---|---|
| Uniqueness | 2 | One creator's grammar plus a mascot niche RasoiDesk owns; fails the swap test. |
| Story fit (QR restaurant) | 3 | Build-up suits "QR order ka safar", but the proof beat (§1.2, 15-20%) has no honest content for us. |
| Feasibility with our toolbox | 3 | Engine, captions, UI are ours (4 without the mascot); mascot (D-A06) and Hinglish VO are blockers (2 with it). |
| Looks hand-made, not AI-slop | 2 | Black-stage frames are tidy (`22`, `29`), but AI poses hit hand/prop tells, R4 reads game-render (`48`, `47`), cadence is a template. |
| Web delivery cost | 2 | ≈16.9 MB per 90 s, no scroll-scrub for VO, heavy live PBR; a 20-35 s silent chapter scores 3-4. |
| Premium feel | 2 | Cut every ~1.2 s, SFX pops, 9:16 on desktop; no slow holds. |

Average 2.3.

## Risks and open questions for the owner

1. **Mascot = the identity and the hardest part:** D-A06 bans the SVG rig; matching `14` means 40+ finished poses with right hands, props and one face, run by hand in Gemini/ChatGPT, plus the "AI-generated / illustrative" credit line.
2. **Do not reuse the stills:** `17`, `22`, `27`, `35`, `52` carry third-party brand art; `09`, `57` show photo avatars although the §12 footer says avatars were not extracted. They stay out of git.
3. **No honest proof for the proof beat:** `design-site.md` bans customer counts, uplift %, savings, competitor comparisons.
4. **Sound and length:** Hinglish at ~210 wpm needs a voice; sound must be opt-in; 65-115 s breaks "no auto motion > 5 s without a pause" unless click-to-play. Spoken grey is large-text-only (4.12:1) and vanishes on the dusk sky (1.43:1).
5. **Owner se poochna hai:** (a) `/` or Instagram/WhatsApp reels? (b) a character at all, given RasoiDesk's? (c) voice: his own, a TTS he has ("mere pass other options bhi hain": which?), or captions plus music? (d) is one "QR order ka safar" chapter the only idea we borrow? (e) can he share the four reels as files so Frame Lab can measure cuts in ms (D-10)?

## Evidence and UNVERIFIED items

- **Doc:** `D:\dev\3D-Styles-Pack\mascot-explainer-reels\MASCOT_EXPLAINER_PROMPT.md` §0-§12, read in full. The folder holds only it and `refs/` (57 JPG, all 1080x1920, no video).
- **Stills viewed (34):** R1 `01 03 05 07 09 10 12 14`; R2 `17 18 19 20 21 22 24 25 26`; R3 `27 29 30 35 36 37`; R4 `39 40 41 45 47 48 51 52 53 56 57`; zoomed `14`, `26`, `36`, `57`. Not viewed: the other 23. §12 descriptions matched every still opened (`01` shows no magnifier).
- **My checks:** words/s recomputed 3.36-3.55 vs the pack's 3.39-3.59 (probably the speech span); pose interval = duration / swaps; contrast; by-eye pixels; no mascot visible in `01 03 27 29 39 40 41`, so §0.2 does not mean "always on screen". Project docs read: `RESUME-HERE.md`, `01-decisions.md`, `design-site.md`, `ai-media-tools-2026-12.md`, `rasoidesk.md`.
- **UNVERIFIED:** every timing (the reels were not watched; a still is one frame); that the originals are three.js; render speed here; crf-17 and web file sizes; Hinglish TTS or alignment; 40+ consistent AI poses (and transparent PNG from ChatGPT); who the avatars in `09`/`57` are; asset and music licences; illustrator cost; the 23 unviewed stills.
