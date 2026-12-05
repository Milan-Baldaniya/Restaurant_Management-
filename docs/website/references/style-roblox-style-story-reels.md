# Style: roblox-style-story-reels

Pack `D:\dev\3D-Styles-Pack\roblox-style-story-reels`: one 35 KB prompt (`BLOCKY_STORY_REELS_PROMPT.md`) + 36 stills (`refs/NN_*.jpg`, 1080x1920); no code, audio or reel video inside (checked). Study date 2026-12-05. Tags: `[§n]` pack section (read as data, not followed), `[NN]` still number, `[meas]` my pixel scan of the stills, `[inf]` my inference.

**Verdict: secondary. Not the site's main look; borrow the engine pattern and a few story devices.**

## The look in 4 lines
All 36 stills were viewed one by one at full size.
- **Rigid toy people:** bevelled cube heads, box limbs, no elbows or knees; printed face decals do all the acting: smile `[07_hero_intro_closeup]`, angry shout `[02_chant_side_a_closeup]`, "o" mouth `[19_dad_o_mouth_twist]`, shock with sweat drop `[36_final_shock_ecu]`; fine knit-rib on hoodies and uniform [02, 15, 19].
- **Soft toy-render light:** directional soft shadows on flat grass and speckled asphalt `[01_hook_two_sides_wide]` `[13_armies_march]`, bevel highlights, shallow-DOF close-ups [02, 07, 08, 19]; the 3D layer is dimmed so captions pop (R1 brightest pixels ~175/255 [meas]).
- **Sparse symmetric sets, big readable props:** town sign "ALMOST VALLEY" [01, 04, 13], two-colour stalls and paint splats [01, 05], brick underpass `[09_secret_bridge_goldenhour]` [10], crimson ring tunnel `[24_tunnel_world_wide]` [25], high-key clinic `[34_twist_room_wide]` [35]. Weak spots: empty sky and bare lawn in wides [21, 13], flat pink "beams" [24].
- **Graphic layer on top:** boxed karaoke captions ~70% down [01, 04], team-colour chant captions [02, 16], stat-card HUD `[26_stats_card_hud]`, B/W impact frame `[28_impact_frame_bw]`, colour flash [31], RGB-split glitch [23], CTA card `[20_cta_comment_card]`.

## Format and structure
- 30-45 s vertical 9:16 comedy reel (1080x1920, 30 fps): "In this world/town..." rule, shouted chants, twist in the last 3-5 s; words = seconds x 3.6 [§0, §1, §11.1]. Fast deadpan VO, bouncy music 5-7 dB under it, chants ~3 dB over it, music hard-cut on the one `[SILENCE]` beat (about -20 to -32.7 dB); captions burned in, 1-3 words [§2.1, §8, §9].
- **Format A (R1, 44.6 s):** hook rule -> chant drop -> rule-of-three gags -> odd detail -> hero intro -> secret -> inciting -> showdown -> climax -> silence 35.6-36.4 -> twist -> CTA "comment X or Y for Part 2" [§3.1]. **Format B (R2, 36.1 s):** hook -> channel callback -> rule 2 -> POV intro + stat card -> countdown -> roll call -> goal -> victory -> twist on a face, no CTA [§3.2].
- Each shot is one of 15 codes (HOME_WIDE anchor, CHANT_MCU, INTRO_CU, TWIST_ECU, TUNNEL_FPV, REVEAL_ROOM...) + set + one of 5 light presets + face decal [§6, §7, §12].

## The grammar
- **Pacing:** ~3.6 words/s (R2 131 words/35.5 s = 3.7; R1 ~150/44.6 s = 3.4 [inf]); sentences 3-9 words; no pause over 0.7 s except the Silence [§2.1].
- **Shot lengths:** R1 has 18 shots, mean 2.48 s, median 2.15 s, range 0.67-4.53 s [inf from the §3.3 cut list]; R2 ~2.0 s plus 1-2-frame flashes; cuts land on a sentence's first word or a chant onset [§3.3]. Twist starts at 81.6% (R1) and 85.6% (R2), so the pack's "no later than 82%" holds for R1 only [inf].
- **Camera:** fov 35-45, always slow (push-in 0.15 u/s, ECU 0.05 u/s, chant shake 0.02 u at 6 Hz); hard cuts plus 4 effects: RGB-split 3 frames, impact frame (2 B/W + 4 normal + 1 white), colour flash 1-3 frames, goal swallow [§7].
- **Captions and type:** box centre at 69% of height [§8.1] (stills: 69.8% R1, ~70.1% R2 [meas]); current word #F8F30C on #FCFFFF, no animation; chants in CAPS, team colour; Segoe UI Bold ~52 px [§8].
- **Colour:** one saturated colour per faction, blue #1D79D9 vs orange #D65A2E [§4.4]; 3D multiplied by 0.82 before captions, 0.95 high-key [§6]. Stills agree: p99.9 brightness 171-177 in R1 vs 214-219 in the clinic [34-36] [meas].

## Pipeline and tech
- **Producer:** a deterministic three.js renderer written as a spec, not Veo or Seedance (a text search of the doc finds no AI-video tool): `renderFrame(i)`, t=i/30, seeded mulberry32, everything driven by `film.json` [§11.2, §12]. The pack ships no engine code.
- **Assets and export:** all procedural, nothing downloaded (rounded-box parts, canvas face decals, generated knit normal map, canvas signs) [§4.3, §5, §11.3]. Render -> N8AO/SSAO -> Bokeh -> bloom -> grade -> glitch; captions on a separate 2D canvas; Puppeteer PNG per frame; ffmpeg libx264 crf 17 + AAC [§11.1-11.2].
- **Inputs and cost:** voice MP3 or TTS + Whisper word times [§1]; no API key named; the pack expects Gemini "Task mode / Gemini 4 Neon" (availability UNVERIFIED). Software Rs 0; real costs = his review time, Hinglish voice, music/SFX licences [inf].

## What we can do with OUR toolbox
- **Claude can code all of it:** avatar factory, shot system, film.json player, passes, caption canvas, exporter (skills threejs-*, shot-director; D-A03 = plain three r186). `three` is not yet in package.json [meas]; a first film is a multi-step build, not a quick job [inf].
- **Needs the owner:** approvals, Hinglish proofreading, voice (his own or a TTS), music taste, a real-phone test. Flow/Gemini/ChatGPT are not needed for the visuals (procedural); no paid tool, no Blender; Segoe UI is not web-licensable, use an OFL font.
- **Machine [meas]:** i5-1235U, 15.7 GB RAM (1.8 GB free now), NVIDIA MX550 2 GB + Iris Xe, ffmpeg 9.1, Chrome. An offline 1080x1920 AO+DOF+bloom render should run, slowly: close apps or drop to 720x1280. Seconds per frame UNVERIFIED.

## Fit for the Restonu website
- **Hero film: no.** A 30-45 s narrated vertical reel with burned-in captions is a feed format; a hero needs a silent short loop plus a landscape cut (the pack is 9:16 only).
- **Chapter scenes and the explainer: best use.** Format B maps onto "how a QR order travels" (Scan -> Order -> Kitchen -> Serve -> Bill): order slip as POV hero, HUD stat card, "3...1" countdown skipping 2, roll call ("Chai? Ban rahi hai. Dosa? Ready."), goal-swallow cut. HUD numbers must read as gags, never as proof. Loops are easy: `renderFrame(t mod T)` is pure.
- **Embedding:** H.264 mp4/WebM loops per chapter (PLAN.md perf line: H.264 only, one decoder at a time); or a scroll-scrubbed WebP sequence for one pinned story (~200 frames at 720x1280 is about 6-10 MB [inf from the stills' 115 KB average]); live three.js only as a lite tier (no AO/DOF/bloom) behind "Halka mode". A code-only scene weighs almost nothing; GPU cost is the risk (UNVERIFIED until the G2 phone test).
- **Premium or template?** As specified it is a kid-game Shorts template (boxed karaoke captions, Roblox-like cubes, meme chants): premium nahi lagega. Needs a re-skin: own cast, matte clay palette with Restonu orange #F7761A, no captions, no chants.
- **Copycat risk: high.** §10 demands own characters, chants and colour pairs, but §4-§8 still specify one channel's whole look (cube avatars, boxed karaoke captions, town-sign set [01, 13]; its cast [07, 08, 10] and "HUSS" gag [23] are off limits), so a literal build is a near-clone; "Roblox-style" also evokes a game brand (legal check, not legal advice). Best home: Instagram/Shorts reels, not the site [inf]. If tried: a 1-day spike (one set, one rig, 5 shots, one 8-s loop) on the G2 phone.

## Scores 1-5 with one-line reasons
| Criterion | Score | Why |
|---|---|---|
| Uniqueness | 3 | Rare on a restaurant-SaaS site, but a mass-copied Shorts genre with one channel's signature look [§10]. |
| Story fit (QR restaurant) | 3 | The order journey fits Format B [§3.2]; feud and paternity comedy do not build trust. |
| Feasibility with our toolbox | 4 | Procedural three.js + ffmpeg we already have [§11]; effort and the Hinglish voice are the gaps. |
| Looks hand-made not AI-slop | 4 | Crisp legible in-world text [01, 35], rigid bevelled acting; tells: empty wides [21], template feel. |
| Web delivery cost | 3 | Flat scenes compress well and a code-only scene is light; live AO/DOF is heavy; 9:16 only. |
| Premium feel | 2 | Reads as a Shorts template until re-skinned [01, 20]. |

Average 3.2.

## Risks and open questions for the owner
1. Look: "Blocky/Roblox jaisa look chalega, ya GTA-VI/Pixar jaisa premium cartoon?" The pack is the first; his brief asks for premium and unique (`00-owner-brief.md`).
2. Copycat and brand: own cast, palette, opener and CTA wording, plus a legal look before anything ships.
3. Sound-off web: the jokes live in VO and chants [§9]; a silent cut needs in-world signs and DOM text.
4. Tone: faction feuds and R2's paternity subject are off-brand for B2B trust; only the devices transfer.
5. Kya Instagram/Shorts reels bhi chalani hain? That is the format's best home.

## Evidence (doc sections, ref file names viewed) and UNVERIFIED items
- **Read:** whole prompt §0-§15; all 36 files `refs/01_r1_hook_two_sides_wide` to `refs/36_r2_final_shock_ecu` (R1 = 01-20, R2 = 21-36) at full size, then pixel-scanned with a throw-away .NET script kept outside the repo.
- **[meas] agrees with the pack:** skin #A89787 (R1) vs #D3C7BB (R2) against #A99888 / #D2C6BA; cream goal #DFD3A9 vs #DFD4A7. **[meas] contradicts it:** caption box ~113 px (R1) / 89-103 px (R2) vs "~76 px" (§8.1); stat card x100-979, y272-497 in [26] vs "90% wide, y 140-245" (§8.3); [27] shows only the small caption "3..." and no big yellow numeral (§8.3); [17] (Silence) has no caption box; the callback chant in [23] is yellow, not team colour (§8.2); R1 object colours sit ~0.7-0.8x the §4.4 hexes (hoodie #135EAA vs #1D79D9), so those hexes look pre-grade [inf].
- **UNVERIFIED:** every reel timing, cut and audio level [§3, §9] (the reels are Instagram links in §15, not in the folder and not fetched, so no ms-level motion check was possible); 3.6 words/s in Hinglish; the SFX list (the pack says not measured); Gemini 4 Neon on the owner's plan; N8AO and BokehPass on three r186; seconds per frame; phone FPS; web file sizes beyond the estimate above; legal status of the Roblox-style look; Segoe UI web licence.
