# Style: photoreal-3d-explainer-shorts

> **Verdict:** poora style mat uthao; sirf formula lo (beat chain, "har phrase = ek prop with readable text", one brand-colour hero set). Best as five props-only 6-8 s chapter loops in Restonu orange, not a 35 s hero film. Average 2.5/5.
> Key: `§n` = pack section; `refNN` = `refs/NN_*.jpg`; **[mine]** = my arithmetic or estimate; **UNV** = UNVERIFIED. Pack = one prompt file + 45 stills (1080x1920, checked); no video, audio or code.

## The look in 4 lines (from the stills you viewed; name the files)
Viewed 32 of 45 (list under Evidence).
1. **Bright game-cinematic CG, not Pixar:** soft high-key PBR sets and props (ref07, ref18, ref22, ref39); stylised-realistic people with big brows and half-lidded eyes (ref04, ref08, ref12), waxy up close (ref08, ref31). §3.1 says "not cartoon".
2. **Colour blocking for phone size:** one teal wall (ref07, ref18, ref31), solid lime/magenta/blue tees (ref01, ref08, ref11), red SALE posters (ref07, ref11); VFX only gold holograms (ref23, ref25), magenta portal (ref29), green X-ray DNA (ref35, ref39).
3. **Every phrase is a prop with crisp text:** $50 tag (ref02), TOTAL $0.00 (ref15), TERMINATED (ref17), UNSENT INVITATIONS (ref21), TARGET YEAR 2115 (ref28). Best frames are DOF macros (ref21, ref22, ref28); weakest are VFX and wides: rainbow procedural bunting (ref20, ref23), blocky portal edge (ref29), faceted stadium (ref45).
4. **One plain caption:** white bold, black outline, one line, centre y~1500/1920 (78%) in all 31 captioned stills I saw (none on the silent epilogue, ref33). Real motion blur on whips (ref06, ref29, ref31, ref35).

## Format and structure
- 9:16, 1080x1920, 29.97 fps, 30-40 s (refs 30.5, 34.7, 39.2 s, §0). One calm narrator, 78-95 words at 2.6-2.75 words/s, second person, chained by but/so/and (§2.1). No intro, CTA or outro; ends within 0.9 s of the last word or on a silent gag up to 4.4 s (§2.2).
- Beats by runtime share (§2.2): HOOK 0-10% (scenario + "but" twist in ~3 s), FIRST_PAYOFF 10-30, TURN 30-45, ESCALATE 45-70, REVERSAL 70-100, optional EPILOGUE. Modes: story (R1, R2) or one-trip scale journey (R3) (§0).
- Each shot is one of 13 codes (§5.2): HOOK_MEDIUM, POV_HANDS, MACRO_INSERT, TWO_SHOT, HIGH_ANGLE, EXPRESSION_CU, ESTABLISHING_WIDE, WALK_TOWARD, CROWD_WIDE, PRESENTER, STUDIO_CONCEPT, SCALE_FLIGHT, FISHEYE_LOW. The picture always shows the phrase on screen; each verb gets a body action within 0.3 s (§5.4, §12).

## The grammar (measured numbers from the pack with section references)
- **Pace (§5.1):** story ~1.2 s per shot (R1: 28 shots in 34.7 s). From R1's 27 cut times [mine]: mean 1.24 s, median 1.10, range 0.4-3.1, 10 of 28 under 1 s. Scale mode: 3-8 s flights, ~8 joins in 30 s. No static shot.
- **Transitions (§5.3):** whip-pan 90-180 degrees in 4-8 frames, blur 2-10 frames; events R1 4, R2 10 (one of 18 frames), R3 1 [mine: 1.15 / 2.55 / 0.33 per 10 s]; also fly-through, match cut, rack focus, 1-2 frame flash. §5.3 says "hard cuts are rare", yet R1 has 4 blurs in 27 cuts (15%); QA needs only 4+ whips and 1+ match move (§12).
- **Camera, light (§4, §5.2):** handheld drift 0.004 rad, push-in 5-10% on faces, fov 35 to 60 on flights; DOF almost always (f/1.4 macro, f/2.8 people, f/8 wide); bloom 0.85, grain 0.03.
- **Captions, colour, audio (§6-§8):** Tahoma Bold #FFFFFF, ~3 px black outline, ~70 px, x=540, centre 78% of height, 1-4 words, no karaoke or box. Teal #4EA6BC-#52AAC2 (measured; other hexes "approx."), lime #5ED13A, SALE red #D7263D. VO about -14 dBFS, music 11-13 dB under it, foley on every action.

## Pipeline and tech
- **Producer (§9):** deterministic **three.js**: `film.json` to `renderFrame(i)` at t=i/29.97 (seeded PRNG), Puppeteer frames, ffmpeg mux (H.264 CRF 16, AAC 192k); whip blur = 8-16 averaged sub-frames; pmndrs post (N8AO, DOF, bloom); captions on a 2D canvas. **No Seedance, Veo or Omni anywhere in the pack.**
- **Assets are downloaded (§10):** Poly Haven and ambientCG (CC0), Sketchfab (CC-BY needs credit), MakeHuman/MPFB2 + Mixamo (free Adobe login, "don't redistribute raw files"), FBX to GLB via Blender or FBX2glTF. Code-made: text props, VFX, counters, space.
- **No engine ships**, only prose and a `film.json` excerpt (§9.5); written for "Gemini 4 Neon, Task mode" (header), UNV it exists on the owner's plan. Cost: no paid API, Rs 0 software; the owner pays in logins, manual downloads, a VO decision and our render hours.

## What we can do with OUR toolbox
- **Claude can code:** the engine (plain three r186 per D-A03, camera splines, sub-frame blur, captions, Puppeteer + ffmpeg 9.1; Chrome and Node 22 present per RESUME-HERE) and every Hinglish text prop spelled right by construction (QR tent, chit, kitchen screen, bill).
- **Owner / missing:** Mixamo and Sketchfab logins, VO or TTS pick, low-end phone test. No Blender (the pack's FBX-to-GLB step and MPFB2 assume it; FBXLoader or FBX2glTF may stand in, UNV), no paid assets, no ChatGPT video; Flow/Gemini are not part of this method.
- **Limits:** free RAM ~0.8 GB (RESUME-HERE): 4096 shadows + N8AO + DOF + skinned humans in headless Chrome must render in chunks; GPU and speed UNV. [mine] ~1,040-1,175 base frames per film + ~600-1,200 whip sub-frames.
- **Hardest:** humans and Indian food (plastic food is a slop tell, `design-site.md`). The best refs (ref21, ref22, ref26, ref28) need no people: props + POV hands + screens is the buildable subset.

## Fit for the Restonu website
- **Hero film: no.** 1.2 s cuts, burnt captions, foley, no CTA by design (§2.2); site rules: no auto motion over 5 s without a pause, text in the DOM (`design-site.md`).
- **Chapter scenes: yes, edited.** "Ek order ka safar" = Scan, Order, Kitchen, Serve, Bill (PLAN section 10): five 6-8 s props-only scenes in one set in brand orange #F7761A (§11 wants an own wall colour): QR tent, phone, chit, kitchen screen, bell, bill, Hinglish text coded, POV hands, macro DOF, whip or match cut between chapters. "Realistic" (D-08) in kind, not fidelity (UNV).
- **Embed:** only baked H.264/WebM loops + poster: 720x1280 at 1.5-2.5 Mbps is ~1.5-2.5 MB per 8 s [mine], five chapters ~8-12 MB. Frame-sequence scrub (~1,040 frames) fits slow single moves, not whip cuts. Live three.js: the §4 stack won't run on a low-end phone, and shipping Mixamo clips breaks §10 (legal reading UNV). Captions as DOM/WebVTT (more languages later, D-03).
- **Premium or Shorts template?** A Shorts template by construction (§2-§8); macros feel premium (ref22, ref28), acting does not (ref04, ref08, ref31).
- **Copycat risk: high** if we keep teal + lime tee + plain caption + brand on every prop, the channel's signature (its name is on ref06, ref07, ref12, ref18, ref22, ref26; §11 says the wall colour makes it recognisable). Use orange and our own caption type.

## Scores 1-5 with one-line reasons
| Criterion | Score | Reason |
|---|---|---|
| Uniqueness | 2 | One channel's recognisable look (§11); only our props and orange make it ours |
| Story fit (QR restaurant) | 4 | Cause-effect chain of literal props = order journey; formula is for paradox topics, not promos |
| Feasibility with our toolbox | 2 | Engine is prose only; humans, food, 0.8 GB RAM, no Blender; 3 if characters are dropped |
| Looks hand-made not AI-slop | 3 | Code text is spelled right, but uncanny faces and asset-flip bits (ref08, ref20, ref29, ref45) |
| Web delivery cost | 2 | Only baked loops work; live and scrub paths fail on low-end phones |
| Premium feel | 2 | A Shorts template by design; only macros feel premium |

Average 2.5.

## Risks and open questions for the owner
1. A "viral Shorts" look on a premium site? He asked premium, unique, not AI slop (`00-owner-brief.md`).
2. OK with no human characters (hands only)? It removes uncanny faces and Mixamo licensing. Same for 3D Indian dishes (plastic-food risk): show QR, phone, chit, bell instead?
3. VO: own Hinglish voice, TTS or music only? The 2.6-2.75 words/s figure is English (UNV for Hinglish).
4. Will he judge the three source Shorts (links in §14)? I had stills only, so D-10 (frame-by-frame video) is unmet for motion.

## Evidence (doc sections, ref file names viewed) and UNVERIFIED items
Evidence: §0-§14 read in full; viewed refs 01 02 04 06 07 08 11 12 15 17 18 20 21 22 23 25 26 27 28 29 31 33 35 36 37 38 39 40 41 43 44 45; all 45 stills' sizes checked.
UNVERIFIED:
- All timings and audio levels (cuts, whip frames, dBFS, words/s): the pack's own claims; no video in the pack, the three Shorts not watched. The originals' real toolchain (§9 is a recommended build, not a reverse-engineering).
- "Gemini 4 Neon / Task mode"; render speed, GPU and RAM headroom; web file sizes (mine); FBX to GLB without Blender; Mixamo and Sketchfab terms for web delivery.
- 13 stills not viewed (03 05 09 10 13 14 16 19 24 30 32 34 42): only §14's table covers them.
- ref43 shows a galaxy and "same distance" but no arrow (§14 calls it an arrow overlay); ref36 is dark green, not teal (§3.3 lists 34-36 as teal-cyan).
