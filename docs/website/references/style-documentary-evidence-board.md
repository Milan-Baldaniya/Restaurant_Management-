# Style: documentary-evidence-board

*One skill doc (`GEMINI_NEON_SKILL.md`) + 25 stills; no video, no code. **Bottom line (seedha):** partial fit, 3.3/5. Steal ONE mechanic (D-A05): a camera gliding along a red string between pinned things, clocked by scroll. Not the skin, not the hero.*

## The look in 4 lines (from the stills you viewed; name the files)
1. **World:** dark teal felt "board", faded topo map, one warm lamp pool, heavy vignette, flat 2D: `01_phoenix_year_card.jpg`, `13_phoenix_network_reveal.jpg`, `20_nvidia_map_pins.jpg`.
2. **Objects:** cream-bordered photos (mostly B&W) tilted a few degrees, lined memo cards, black mono tags with a `_` cursor, thin red strings and pins: `08_phoenix_reveal_photo_pinned.jpg`, `09`, `12`, `19`.
3. **Ink:** red is the only accent: overshooting wobble circles, uneven underlines, `CONTESTED` / `PROBED` stamps (`11`, `24`), a strike-through resolving to serif `STILL UNSOLVED.` (`14`), then a red title (`15`).
4. **Type and interludes:** bold book serif over caps typewriter mono (`01`, `16`, `25`); double-border intertitles with red corner dots (`06`, `23`); sepia silent-film maps and stick-figure scenes (`04`, `05`, `22`).

## Format and structure
- **Length, sound:** 60 s standard shape (owner picks up to 10 min), 1920x1080, 30 fps MP4 (Stage 2, Sec. 0, 4). A calm VO is the master clock; no captions, only diegetic text; music drone ducked under speech, an SFX per object (Sec. 2.3, 7, 12).
- **Beats (Sec. 4):** `YEAR_CARD > CONNECT > VINTAGE_2D_INSERT/INTERTITLE > REVEAL_PHOTO > DOC_FOCUS(+underline+STAMP) > REVEAL_PHOTO > NETWORK_REVEAL > THESIS > TITLE_GLITCH`; the worked plan is 7 beats of 4/10/10/9/12/7/8 s (Stage 3B). One rule: every visual event fires on a spoken word (Sec. 0).
- **A "shot"** is not a cut: a camera stop on one object of one fixed 7680x4320 board, a full-frame card, or a sepia 2D insert. The last pull-out shows every earlier item in place (Sec. 5.1; `13` = 4 photos, 2 memos, 8 tags).

## The grammar (pack numbers, with section references)
| Area | Pack number | Sec. |
|---|---|---|
| Pacing | new event every 1.5-3 s, never >2.5 s empty; 0.6-1 s hold after a reveal; event starts 2 frames before the word | 5.3 |
| Shot length | cards 2-4 s; photo/memo/route stops 3-10 s; sepia insert 6-12 s; wide reveal 3-5 s | 4 |
| Camera | never stops: +4-8% push-in, 10-30 px drift, easeInOutSine; whip-pan 8-12 f (0.27-0.4 s) with blur; glide 18-30 f; memo fills 60-70% of width | 5.2 |
| Cuts | camera moves, not cuts; hard cut only into cards; iris 14 f only for sepia; glitch 4-6 f only on the title | 5.3 |
| Captions | none; tags type on at 18-24 chars/s, memos 25 chars/s; max 2 stamps/min | 2.3, 3.2-3.6 |
| Colour | board `#1f3634`, paper `#ebe4d0`, tag `#0e1413`; red `#c8202a` the only accent; grain 4-6%, vignette -55% | 2.1, 2.2 |
| Type | bold book serif + mono caps, +6% tracking; tags read `PLACE · TIME` | 2.3 |

Pack specs, not measurements (seconds conversions mine); no video is in the folder, so real holds and moves are UNVERIFIED. Stills match the colour tokens once vignette and dimming apply (tag `#0f1513`, intertitle `#090a05`), but not every spec (Sec. 3.1 says B&W photos; `08` is colour).

## Pipeline and tech
- **A prompt, not software:** it tells Gemini "4 Neon" (Task mode) to research and write beats + VO, then, after the owner uploads an ElevenLabs MP3 and photos, to transcribe with word timestamps and render (Stage 1-4). No renderer ships.
- **Renderer:** deterministic, every frame a pure function of the frame number; Python + Pillow/NumPy or Canvas in headless Chromium, piped to ffmpeg `libx264 -crf 17` (Sec. 9). A 2D camera over one flat raster with parallax (Sec. 5.1): not three.js, not 3D, not Seedance/Veo, no AI video.
- **Assets, cost:** all procedural except photos (owner uploads or AI "archival-style", Sec. 3.1); map source not stated. Needs Gemini 4 Neon + ElevenLabs (neither verified for the owner's plan; ElevenLabs is outside D-05). Our build needs no paid tool.

## What we can do with OUR toolbox
- **Claude can code all of it** as `render(t)` in Canvas2D or plain three.js ortho (D-A03), exported with ffmpeg/HyperFrames (installed, RESUME-HERE). Tags, strings, circles, stamps and plan drawings are geometry-native (D-A06); Hinglish is Roman script (D-03), so the Latin fonts work.
- **Needs the owner:** dish photos (phone, Nano Banana, ChatGPT Images; AI-food tells in `ai-media-tools-2026-12.md`) and, only if VO-locked, a Hinglish voice (no TTS in his stack). Not needed: Flow/Veo, ElevenLabs, Gemini 4 Neon.
- **RAM:** about 0.8 GB free vs a 7680x4320 board = about 133 MB per RGBA layer (my arithmetic): use per-card textures with GPU transforms, one frame at a time into ffmpeg. Render time not measured.

## Fit for the Restonu website
- **Best use: "how a QR order travels" as ONE scroll-bound board.** Floor plan = the map (Stage 3A allows it); red string = Scan -> Order -> Kitchen -> Serve -> Bill (the planned order-tracker nav); tag `TABLE 7 · 8:42 PM_`, stamp `ORDER PAKKA`, last pull-out = poora restaurant ek board par. Chapters = camera stops. Product UI only as pinned mono printouts (Sec. 11 bans "modern UI", Sec. 12 bright colour).
- **Not a hero film, not loops:** linear, VO-locked, noir; the owner's pins are object-led food visuals (`pins-frame-analysis.md`). Only 3-6 s pin + string + stamp micro-loops.
- **Embed:** live Canvas/three.js bound to scroll (scroll replaces the VO; text stays DOM) plus a short MP4/WebM for social and reduced-motion. The pack's grain-heavy 1080p master is tens of MB (UNVERIFIED); 1800 frames rule out a frame-sequence. Mobile: the grain + vignette pass is fill-rate heavy (UNVERIFIED), run it at 0.5-0.75x.
- **Premium or Shorts template:** broadcast-grade hierarchy (`13`-`15`), but it is the faceless-channel template (Sec. 0 names the "RealLifeLore / Fern school"). Premium only re-skinned: orange `#F7761A` accent, own paper and type.
- **Copycat:** pack tokens + 13 tags = a 1:1 clone. RasoiDesk already has a corkboard and hanging KOT tickets (`rasoidesk.md` lines 6, 10; INDEX "Avoid"), so no pinned memos. Named real people in `09`, `12`, `17`, `19`: never reuse.

## Scores 1-5 with one-line reasons
| Criterion | /5 | Why |
|---|---|---|
| Uniqueness | 3 | "Order as case file" is fresh; the look is a known channel template (Sec. 0) and RasoiDesk has the corkboard/KOT objects. |
| Story fit (QR restaurant) | 3 | Route + stamp + wide reveal fit Scan to Bill; scandal mood and "no modern UI" (Sec. 11) fit hospitality poorly. |
| Feasibility with our toolbox | 4 | Code + ffmpeg, deterministic (Sec. 9), no paid tool; risks are 0.8 GB RAM, map and photo sourcing. |
| Looks hand-made not AI-slop | 3 | Wobble circles and stamps read hand-made (`11`, `24`); flat code silhouettes (`05`, `22`) and AI photos read template. |
| Web delivery cost | 3 | A live scroll board is light (flat 2D, a handful of textures; `13` has 6 cards); the pack's grain-heavy 1080p master is not. |
| Premium feel | 4 | Palette and serif/mono hierarchy look broadcast-grade (`13`, `14`, `15`); the mood is noir, not hospitality. |

Average 3.3.

## Risks and open questions for the owner
1. **Mood:** case-file mystery for hospitality, or warm and appetising like your pins? Yeh baaki sab decide karta hai.
2. **Skin:** dark teal + red (recognisable, copy-like) or re-skin to orange/warm?
3. **Clock:** scroll-locked (we build it) or a Hinglish VO (who voices it)?
4. **Photos:** your real dish photos or AI stills? Fewer is safer.
5. **Fake proof:** "evidence" invites invented exhibits; keep every card illustrative, no made-up counts or testimonials (RESUME-HERE; pack Sec. 10).
6. **Frame evidence:** stills only. Need the sample MP4s to measure holds and moves with Frame Lab before trusting the numbers.

## Evidence (doc sections, ref file names viewed) and UNVERIFIED items
- **Doc:** `GEMINI_NEON_SKILL.md` read fully (Stage 1-4, Sec. 0-14), treated as data. **Stills viewed (all 25):** `01_phoenix_year_card.jpg` to `25_ghostarmy_year_card.jpg` (01-15 Phoenix Lights, 16-24 Nvidia, 25 Ghost Army); short IDs like `13` mean `refs/13_*.jpg`. **Also read:** `RESUME-HERE.md`, `01-decisions.md`, `INDEX.md`, `rasoidesk.md`, `pins-frame-analysis.md`, `style-pack.md`, `ai-media-tools-2026-12.md`; ffmpeg pixel samples of 01, 02, 04, 06, 11, 13, 14, 15, 18, 24 (stdout only).
- **UNVERIFIED:** (a) Gemini 4 Neon / Task mode on the owner's plan; (b) the tutorial video was not watched, "viral" is the pack's word; (c) real motion timing; (d) map source; (e) file sizes, render time, mobile fps; (f) ElevenLabs price, licence, Hinglish quality; (g) whether sample photos are real or AI; (h) the `EX.` numbers and lamp drift of Sec. 13 are not visible in the stills.
