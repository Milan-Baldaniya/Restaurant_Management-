# Style: ink-story-shorts

<!-- Evidence rule: each claim cites a pack section (guide = ANTIGRAVITY_GUIDE_INK_STORY_SHORTS, pipeline = INK_STORY_SHORTS_PIPELINE), a ref file, or my measurement, else UNVERIFIED. Third-party frames stay out of git. -->

**Verdict (seedha):** take its camera grammar and the "one continuous take per chapter" idea; not its look or pipeline as packed (a 1:1 copy of one Shorts channel, on paid tools the owner lacks). Average 3.0 / 5. Per D-10 the approved test clip M01 was frame-dumped (all 240 frames measured, four move windows viewed frame by frame); the three source shorts are not in this copy, so they were read through the pack's 2-s sheets and 16 move strips.

## The look in 4 lines
1. **Ink people:** bold variable black contour, flat fills, hatch ticks, stipple, round blush, pink-to-red skin, deadpan lids: `52_v3_principal_medium_classroom`, `08_v1_boy_aims_dof_sun_disc`, `35_v2_sultan_throne_symmetric`, `38_v2_gold_chest_topdown`.
2. **Light:** hard cobalt shadow blocks on salmon/peach ground, pale sun or moon disc: `16_v1_topdown_rider_long_shadows`, `01_v1_lead_rider_closeup_sunset`, `44_v2_arena_wide_crowd` (dozens of distinct faces).
3. **"Flat only" (guide §3.1) is half true:** lamp, chandelier, god-ray, underwater and stadium stills carry glow, haze, soft blur: `19_v1_poker_table_lamp_pool`, `26_v1_saloon_chandelier_wide`, `41_v2_god_rays_kennel`, `60_v3_underwater_god_rays`, `30_v1_stadium_mascot_floodlights`.
4. **Frame habits:** centred symmetric hero (`35`, `52`), straight top-down (`16`, `38`), insert (`65_v3_medals_sparkle_closeup`), gold caption at ~80 % height. M01 is a bit softer (sky gradient, soft shading) but its 1:1 crop still shows ink, stipple, blush.

## Format and structure
- 85-105 s, 1080x1920, 24 fps, 230-285 words (2.7 w/s), ~9 takes of 6-12 s (guide §4.1, §1, §7); on the three contact sheets almost every 2-s sample is a new composition.
- Beats: cold open (14 words max, 0-4 s), stakes with numbers, first quote (10-25 s), counter-intuitive choice, time jumps, 2-5-word climax, twist in the last 8-15 s, no CTA; one sentence = one camera beat (pipeline §3.1, guide §4.2).
- A shot is one continuous camera travel through 3-6 compositions (guide §6); ~35 % face close-ups, 35 % mediums, 20 % wides/top-downs, 10 % inserts (pipeline §4.3, approx.).
- Sound: narrator + character voices, ambience bed, whoosh per move, event SFX, -16 LUFS, gold burned-in captions (guide §4.3-4.4, §12). M01 final has no captions (-16.3 LUFS, my ebur128). Source stories are guns and killings (sheets v1 0:14-0:16, v3 0:06-0:20): only the formula transplants.

## The grammar
- **Pacing** (pipeline §2.1, v1/v2/v3): new framing every 1.31/1.52/1.78 s; hard cuts 14/6/10; soft moves 51/46/29; move median 0.42/0.38/0.58 s (9-14 frames); nearly-still frames 21/33/26 %.
- **Take rules** (guide §0.8, §6): ~5 setups per 10 s; moves 0.8-1.2 s; at most 2 big moves per take; lens 24-35 mm moving, 40-50 mm faces; faces in the upper two thirds; foreground occluders in ~30 % of shots (pipeline §4.3). 18 named moves; the 16 strips I viewed span 0.6-3.7 s (file names).
- **Colour and type** (pipeline §2.2, guide §3.3, §4.4; `finish.py` read): median luma 0.36-0.42, saturation 0.45-0.52; shadows `#30466F #384B76 #174F90`, light `#DE9F8C #EABEA4`, accents `#D2AA36 #456CAF`; captions Poppins Bold 80 px `#DCA906`, 6 px `#0B0B0B` stroke, y=1540 (80 %), 1-4 words, 3-frame fade.
- **My frame read of M01** (24 fps, frame = 41.7 ms; plan = `take_M01.json`):

| Plan | Delivered |
|---|---|
| orbit 2.2-3.4 s | ~0.8 s of travel (f57-f75): a passer-by's jacket wipes the lens 2.25-2.67 s, the porter's apron 2.88-2.96 s (scene 0.23 at f69) |
| crane to top-down 4.5-5.5 s | hold to f112, tilt-over f113-f121 = 0.38 s |
| descent 6.2-7.2 s | f157-f165 = 0.38 s; high-oblique -> eye level between 6.667 and 6.708 s |
| push 8.0-8.8 s | smooth to 8.667 s, then a snap at f209 (scene 0.12): new full-width face, new background |

  No true cut (max scene 0.23); 27.6 % of frames nearly still (YDIF below 3, my threshold). Moves of 0.8-1.2 s are asked for, 0.4-0.8 s arrive (only the orbit leans on foreground wipes). **Leak:** at ~6.25-6.6 s the top-down's bottom edge shows capsule legs and a grey blob copied from the previs (side by side, f150/f156): the quality-bar clip still has guide §13 failures #7/#8.

## Pipeline and tech
- **The pixels are not three.js.** A deterministic three.js r170 previs (procedural; headless Chrome + puppeteer-core -> PNG -> ffmpeg; `capture.mjs` read) only guides camera and blocking and renders pink-sphere and capsule blobs (`keyframes_vs_previs_mockups.png`). The look comes from kie.ai GPT Image 2.6 Flare keyframes (12 per M01 take) plus Seedance 2.5 reference mode (previs video + all keyframes + character sheet), 2 drafts per take, leakcheck before 1080p (guide §1, §9-11, §14). Generative, not deterministic.
- **Needs:** `KIE_API_KEY`, `ELEVENLABS_API_KEY`, faster-whisper, Node, Chrome, ffmpeg, Python. Export H.264 1080x1920 CRF 16 + AAC 320 (guide §12); M01 master = 100.6 MB for 10 s (my ffprobe).
- **Cost:** guide §1: 340 + 1,900 credits = 2,240 per 10-s take (~20,000 + 1,500 per 90-s short). kie.ai pricing page: 1 credit ~ $0.005, failed tasks free: ~$11 per take, ~$108 per short; five chapter takes ~ $60-70 before rework (allow x2), plus ElevenLabs for any voice.

## What we can do with OUR toolbox
- **Claude can code:** the previs (reuse `previs/src/camera.js`, `kit.js`), take and keyframe-slot data, beat sheets and prompts, ffmpeg finish, frame-diff QC like mine, the web embed.
- **Owner by hand (D-05):** ~60 ink keyframes in Nano Banana/ChatGPT (12 slots x 5 takes) and the clips in Flow. Flow's support page lists first+last Frames-to-Video (4/6/8 s) and Ingredients (8 s only) but no reference-video input, so the pack's key trick (previs as camera path) cannot be assumed; Omni UNVERIFIED.
- **Paid, not owned:** kie.ai, ElevenLabs. The owner has "other options bhi": ask.
- **RAM/GPU:** free RAM 2.2 GB of 16 GB (docs say ~0.8 GB), MX550 2 GB + Iris Xe; my ffmpeg encodes ran fine; previs capture needs `--scale 0.5`; no local video model. Claude-coded 3D gives the failure boards (`F01` too 3D, `F06` capsule crowd), not inked faces; objects might take an ink shader.

## Fit for the Restonu website
- **Chapter takes, not a Shorts film:** five muted 8-s takes on the order-tracker nav (Scan, Order, Kitchen, Serve, Bill): M08 push-into-window as "order flies into the kitchen", M07 crane-follow on the plate, top-down on the table; Hinglish as DOM text (D-03, non-negotiables), no VO, no gold captions. A hero loop is weak: a travelling take does not loop, and 9:16 needs a crop on desktop.
- **Embed (measured on M01, 10 s):** 720x1280 H.264 CRF 28 1.80 MB, VP9 1.97, AV1 1.49; 540x960 0.94 MB; scrub-friendly short-GOP 3.69 MB; canvas WebP 540x960 x 240 frames 8.82 MB. Ink lines survived CRF 28 (viewed). So per-chapter MP4/WebM (~5-9 MB for five), not frame-scrub; live three.js cannot give this look (my judgement). Mobile decode untested.
- **Premium or template?** Camera travel is premium; pink caricatures + gold captions + narrated story read as "AI storytime Shorts" (my judgement), the AI-slop reaction in `00-owner-brief.md`. **Copycat:** the pack aims at one channel's style, camera, pacing and captions 1:1 (guide intro, §0.10); reuse none of its captions, pink-for-all skin or palette (D-A01).

## Scores 1-5 with one-line reasons
| Criterion | Score | Reason |
|---|---|---|
| Uniqueness | 2 | Built to match one channel 1:1 (guide §0.10); gold captions, pink skin, cobalt/peach are its signature. 3 if re-skinned. |
| Story fit (QR restaurant) | 4 | A camera travelling through a space is the order's journey; M08, M07, top-down map to our 5 steps. Story formula does not. |
| Feasibility with our toolbox | 2 | Needs kie.ai + ElevenLabs (not owned); Flow has no documented video reference; ~60 hand-fed keyframes. |
| Looks hand-made not AI-slop | 3 | 1:1 crops show real ink, stable lines (f216/f217 diff = grain only); motion has AI tells: repeated face template in the crowd (f84), wipe-cuts, snap at 8.708 s, previs leak. |
| Web delivery cost | 4 | Muted chapters are 0.9-2.0 MB per 10 s (measured); frame-sequence scrub 8.8 MB (avoid); 100 MB master must be re-encoded. |
| Premium feel | 3 | Cinematic camera and light; caricature men, gold captions, 9:16 Shorts format read creator template. |

Average: 3.0.

## Risks and open questions for the owner
1. Does he own kie.ai, ElevenLabs or the "other options"? Without them only the grammar survives.
2. Caricature OK for a premium SaaS? Which skin and cast for Indian staff and guests (pink-for-all is a pack rule)?
3. Even the approved clip has a leak and near-cuts; ~12 keyframes + leakcheck per take; allow 2x rework.
4. Copying a channel's look: legal side UNVERIFIED, owner decides. AI-media rules apply (watermark cropped, credit line).
5. Before any spend: one Flow test, 8 s from two styled stills, to see if the ink style survives an orbit.

## Evidence (doc sections, ref file names viewed) and UNVERIFIED items
- **Read:** guide §0-16, pipeline §0-14, README, 4 prompt blocks, `take_M01.json`, `seedance_prompt_M01_v2.txt`, `finish.py`, `kie.mjs` (first 60 lines), `capture.mjs`.
- **Viewed:** stills `01 08 16 19 26 30 35 38 41 44 52 60 65`; strips `M01`-`M16`; 3 contact sheets (`TeyquR714aM`, `J7AQB3W_VWY`, `4dQZZ1sYVwY`); `keyframes_vs_previs_mockups.png`; `F01 F06 F09`. ffmpeg on the two M01 videos (scratchpad only): 0.25-s sheet, every frame in 2.21-3.17, 4.38-5.08, 6.25-7.21, 8.33-8.96 s, 1:1 crops f84/f216, f216/f217 diff, previs sheet, bottom-edge compare (f150/f156), per-frame stats, web test encodes. Web (WebFetch summaries): `kie.ai/pricing`, `support.google.com/flow/answer/16352836`.
- **UNVERIFIED:** (a) `refs/videos`, `pilot/`, `.env` are missing from this copy, so pipeline §2 numbers are the pack's claims, cross-read only on sheets, strips, M01; (b) luma: mine 0.52 (YAVG/255) vs 0.36-0.42, method unstated; (c) id "GPT Image 2.6 Flare" (kie page lists GPT Image 2); (d) Flow Omni video reference; (e) legal; (f) low-end Android decode; (g) Hinglish TTS; (h) not viewed: F02-F05, F07, F08, F10, E1-E8, S1-S9, character sheet, L1-L5, other `06_APPROVED` images; `keygen`, `keyplan`, `leakcheck`, `el` not read.
