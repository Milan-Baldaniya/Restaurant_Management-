# Style: mannequin-doc-3d

*Pack `D:\dev\3D-Styles-Pack\mannequin-doc-3d` = one prompt file + 61 stills, no video. Refs are cited by number (`22` = `22_room_wide_dateline`); `§` = prompt section. Verdict: **grammar le lo, genre nahi.** Borrow camera, light and label craft for one short chapter film; do not clone the true-crime look. Average 3.0/5.*

## The look in 4 lines (from the stills viewed; files named)
1. **Glossy faceless mannequin, real cloth:** hard specular streaks and window reflections on head and arms; wool suit and blue tie (`06_low_angle_hero_suit`), heather-cotton tee and denim (`31_front_medium_with_dog`), green hooded jacket (`16_bedroom_monitor_glow`); signature pose `56_frozen_hands_on_head`.
2. **Low-key motivated light:** dark rooms lit by screens and RGB (`16`, `22_room_wide_dateline`) or almost nothing (`49_dark_room_window_wide`), crushed blacks, cold blue-grey plus one saturated accent; the plastic takes the room's colour (teal `17_name_label_scramble`, peach `44_split_two_rooms_cutaway`); warm exception `36_warm_daylight_apartment`.
3. **Shallow focus, clutter, uneven environments:** blurred foregrounds (`22`, `31`, `60_prison_cell_medium`), razor-DOF macros (`18_macro_desk_props_dof`, `28_ecu_keyboard_hands`); but the street `14_textured_terraced_street` is soft low-res brick and `13_wireframe_city_flythrough` has glitch smears.
4. **Thin 2D layer:** bottom-left dateline or name label in bold white sans with red glow on a crosshair grid (`02_crane_topdown_dateline`, `22`, mid-scramble `17`), `[n]` source tag (`01_wireframe_build_in_exterior`, `22`), black-red grid for chapter card and diagram (`20_chapter_card_grid`, `29_red_grid_node_diagram`).

## Format and structure
- **Long-form, not a Short:** 23:05 true-crime documentary, 2.35:1, 25 fps (§0.5). Cold open (0:00-1:00), turn to protagonist, stakes montage + "And this is their story.", title card, 4 chapters (1-2 s black, chapter card, place+year dateline, cliffhanger line), consequences, kicker (§1, §2.2).
- **VO yes, captions no, music yes:** calm present-tense narrator, 3,812 words / 1,385 s = 165 wpm, short punches between 15-25-word explainers (§2.1); on-screen text is datelines, labels, `[n]` sources, quote cards (§8); dark ambient bed 12-20 dB under the voice (§9).
- **One VO sentence = one shot** (§6.4): establishing + dateline, wide, over-shoulder on a screen, 2-4 macro inserts, front push, ECU hands, new wide. Only ~50% of runtime is mannequin 3D; the rest is graphics, documents, archive and maps (§3), and archive or real documents are not reproducible for us.

## The grammar (measured numbers from the pack, with section references)
| Item | Pack number (§) | My check on the stills |
|---|---|---|
| Frame | 2.35:1, 1920x818, 25 fps (0.5, 6.1) | 61 of 61 stills are 1920x818 |
| Light | median mean-luma 0.21 (0.05-0.45), p1 0.004, p99 0.78, saturation 0.27, corner/centre 0.68 (7.1) | 54 stills: 0.212, 0.006, 0.774, 0.258, 0.67; extremes `53` 0.054, `39` 0.454. But 17 of 61 exceed 0.30 (lobby opening `02`-`10` except `05`: 0.31-0.44), so "low-key" means the bedrooms |
| Camera | CREEP ~80%: 0-30 px/s, 0-3 %/s zoom; SWEEP ~20%: 50-165 px/s, 7-11 %/s zoom, up to 4 deg/s roll (6.2); 15 named moves, e.g. `ORBIT_FROZEN` 40-120 deg in 3-4 s, `SPLIT_CUTAWAY`, `FLY_THROUGH`; handheld float 0.05-0.15 deg (6.3) | not re-measured (no video). `15`, `41` show sweep-like blur. The 14-row speed table has 8 rows above the CREEP ceiling, so 80/20 cannot be checked from it |
| Pacing | 3D shots 2-8 s (inserts 2-2.5, mediums 3-5, orbits 4-8); film median 2.0 s, mean 3.2 s, 432 shots (6.4); hard cuts ~90%, 1-2 s black before chapter cards, glitch 6-10 frames (6.5) | 1,385 s / 432 = 3.2 s, consistent |
| Label type | bold geometric sans `#F4F4F4`, red glow `#8E0F14`; left edge 5-9% of width, baseline ~84% of height, cap ~5% (~40 px); scramble 8-12 frames, hold 2-3 s; `[n]` at x~4, y~808 (8.1, 8.2) | `02`: cap 39 px, baseline 83.3%, left 9.1%; `22`: 38 px, 83.1%, 5.7%; `[n]` glyph box x 4-13, y 805-815 |

## Pipeline and tech
- **Engine:** code-only three.js, deterministic `renderFrame(i)`, `film.json`, Puppeteer PNG sequence, `ffmpeg libx264 crf 16` (§10); raster preview, finals via `three-gpu-pathtracer` at 128-512 samples + denoise, "render overnight" (§7.3, §10).
- **Assets are downloaded, not procedural:** mannequin = MakeHuman, Blender headless sculpt, Mixamo rig, Draco GLB, or a free Sketchfab one (§4.1); real garment meshes, a skin shader is "not acceptable" (§4.3); 2-4K PBR + HDRI from Poly Haven and ambientCG (§5.2-5.3). Screens, labels, grids and maps are coded.
- **Keys and cost:** no API key, no paid tool, and no Veo/Seedance/AI video in the pack (grep: zero hits; Gemini is only the intended code-writer). Licences are free (CC0/CC-BY, §5.3, §11); the cost is GPU time: the film is 1,385 s x 25 = 34,625 frames, a 24 s cut is 600.

## What we can do with OUR toolbox
- **Claude can code:** engine, camera moves, wireframe build, scramble labels, grids, phone and kitchen-screen textures, export (three.js skills, shot-director, still-to-film, HyperFrames, FFmpeg installed per `RESUME-HERE.md`). Hard-surface scenes (table, QR tent, phone, pass, ticket screen) are in reach.
- **Needs the owner:** downloads that need a login (Sketchfab, Mixamo; UNVERIFIED), any Gemini/Flow stills or 8 s clips, the Hinglish voice.
- **Missing or too heavy:** Blender (no head sculpt, no baked cloth), a path-tracing GPU. Free RAM was ~0.8 GB at last check (`RESUME-HERE.md`), so 2-4K PBR + N8AO + DOF + path tracing is unrealistic and the headless-Chrome GPU path is untested (UNVERIFIED). The asli wall is assets, not code.
- **Cheaper routes:** (a) stills + 2.5D depth-parallax with `still-to-film` fits "still characters, moving camera" but not a true orbit or fly-through (UNVERIFIED; no depth model installed yet); (b) Flow clips cost few credits (Veo 3.1 Lite 8 s ~10, Omni 720p 24 per 8 s, `research/ai-media-tools-2026-12.md`) but outfit drift, bending hands and gibberish screen text are untested risks, the Google watermark stays on Pro, and "hand-made" drops to 2.

## Fit for the Restonu website
- **Best use, if the owner likes it:** ONE 20-30 s chapter film, "QR order ka safar", five beats on the order-tracker steps: Scan (macro phone, `05_macro_phone_screen_unknown_number`), Order (screen dive, §6.5), Kitchen (`SPLIT_CUTAWAY` dining | kitchen, like `44`), Serve (low hero), Bill (frozen-moment orbit like `56` as the peak); wireframe to textured (`01`, `13`) = the QR assembling into the table. The script formula (present tense, short punches, "Table 7, 8:42 PM" labels, cliffhangers; §2.1-2.2) suits Hinglish. A hero loop is a weak fit: shots advance the story every 2-8 s (§6.4) (my judgement).
- **Cheapest win:** take the 2D layer, not the 3D: dateline, scrambling label, chapter card as DOM text + GSAP in our colours; no video cost, Hinglish stays real text.
- **Embed and mobile cost:** pre-render only: muted `playsinline` MP4/WebM per shot, or a canvas WebP/AVIF sequence for scrubbed beats; live three.js on scroll is easy to wire (§10) but the §7.3 stack suits a desktop GPU (my judgement). A 16:9 crop of 2.35:1 keeps 76% of the width, 9:16 keeps 24%, and the thirds and negative-space framing (§13) breaks, so portrait needs its own camera pass. The 61 stills average 118 KB (measured): 200 frames = 23 MB as frames; MP4 size UNVERIFIED. D-07 defers performance, but this cost is structural.
- **Premium or template? Copycat?** More game-cinematic than Shorts template; premium only in mannequin close-ups (`06`, `56`, `31`), environments uneven (`14`, `13`); cold true-crime + red against Restonu's warm orange, and faceless figures near food may feel eerie (my judgement; `36` shows a warm version works, §7.2). Mannequin + black-red grid + red-glow scramble is the source channel's signature, and the pack forbids its name, logo, sting, grid layouts and sponsors (§11): change palette (brand orange), grid, characters.

## Scores 1-5
| Criterion | Score | One-line reason |
|---|---|---|
| Uniqueness | 4 | Rare in restaurant tech (UNVERIFIED survey) but one channel's signature. |
| Story fit (QR restaurant) | 3 | Step mechanics, phone macros, split cutaway fit the order journey (§2.2, `44`, `05`); true-crime tone, no restaurant or food set (§5.1). |
| Feasibility with our toolbox | 2 | Code is easy; Blender mannequin, 2-4K PBR, path tracing and 0.8 GB RAM are the wall (§4.1, §5.2, §7.3). |
| Looks hand-made not AI-slop | 4 | Deterministic authored frames plus anti-slop rules (clutter, readable screens: §5.2, §13); 2 if made with Veo/Omni. |
| Web delivery cost | 2 | Pre-render only, 2.35:1 vs portrait phones, dark grainy frames, no live path. |
| Premium feel | 3 | Strong close-ups, uneven environments, cold palette is not hospitality-warm. |

**Average 3.0.**

## Risks and open questions for the owner
1. Tone: are faceless mannequins in a restaurant film premium or eerie? Add `06`, `31`, `36`, `56` to the G0 taste board.
2. Brand orange instead of red, and our own label and grid language: OK?
3. Aspect: landscape chapter film plus a separate portrait pass, or portrait-first?
4. Your PC: GPU and free RAM during renders? One test shot shows the real cost.
5. Appetite: 3D and AI food is the weakest area (`research/ai-media-tools-2026-12.md`); OK with no food on screen (QR, phone, kitchen screen, bell)?
6. Hinglish VO: who voices it? The pack's "AI generated voice" tag (§2.3, §11) matches our AI-label rule.
7. The stills show real brand marks (GIGABYTE `16`, SONY `22`, GEFORCE RTX `19`) and a news-site page with a publisher wordmark and headline on a monitor (`31`; crops checked): our sets need fictional brands (§11), and no still goes into git.

## Evidence (doc sections, ref files viewed) and UNVERIFIED items
- **Read in full:** `MANNEQUIN_DOC_PROMPT.md` (§0-§14). Context: `RESUME-HERE.md`, `00-owner-brief.md`, `research/ai-media-tools-2026-12.md`.
- **Stills viewed (26 of 61):** 01, 02, 05, 06, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 26, 28, 29, 31, 36, 41, 44, 49, 53, 56, 60. The other 35 were not opened (script stats only).
- **My checks:** read-only PowerShell + System.Drawing on all 61 JPEGs at 240x102, Rec.601 luma, corners = four 15% patches vs a 30% centre (my definition); the "54" drops `01`, `12`, `13`, `20`, `29`, `35`, `42` (wireframe, map, graphic; picked from §14 names).
- **UNVERIFIED:** (1) every motion and audio number (§6.2, §6.4, §9): the film (youtu.be/PmtFtWVrxFE) is not in the pack and I did not fetch it, so no frame-by-frame or ms read was possible (owner's D-10); next: get the film file (yt-dlp is not installed yet) and run Frame Lab on dense windows, e.g. the `56` orbit claimed at 164 px/s; (2) the pack is a prompt only, its pipeline was never run by us; (3) render time on this PC; (4) free mannequin and clothes quality, Mixamo login; (5) MP4/WebP sizes; (6) Veo/Omni identity drift; (7) competitor use of the style; (8) 2.5D limits.
