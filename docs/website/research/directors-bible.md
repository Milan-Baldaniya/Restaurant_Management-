# Director's bible (V2): camera, light, cut and 8-second clips

2026-12-05 · feeds D5 and V3. `[tag]` = source (legend at the end); untagged text = our own proposal, UNVERIFIED until tested on a phone; `(U)` = fact not verified. Web codes: **S** scroll-scrubbed transform · **P** parallax layers · **3D** three.js camera path · **B** bake into the clip.

**Director ka kaam:** decide, second by second, what we look at, where we stand, how we approach [fd]. A shot = subject+action, size, angle, lens, move, limits [fd]; it stays only if it changes what the viewer knows or feels [ts Story].

## 1 Shot sizes, angles, lenses

| Size | Job [C1] | On a phone (9:16) |
|---|---|---|
| Wide / extreme wide | person small in the place: location, grandeur, isolation | reads small: add a scale ruler [ts Space] |
| Medium / close-up | waist up; face or chest up: emotion, body language | the "table" shot; frame by width, else only a nose; faces in the upper two thirds [ink§6] |
| Extreme close-up / insert | one detail: eyes, a meaningful object | our hero scale: QR tent, phone screen, ticket, plate rim |

**Angles:** eye level = neutral; low = hero [pipe§4.2]; top-down 90° = graphic [pipe§4.2], our pick for a table; Dutch/roll = unease [mv 19], not for food; OTS = a shoulder in frame; POV = the eyes, hands + phone at the bottom [mv 17]. **Lens:** 24-35 mm for moves, 40-50 mm for faces [ink§6]; wide = deep focus, vast; long = shallow, intimate [C7]. Vertical frames: tilt, pedestal, crane, depth carry; truck and pan read narrow [sk Rules].

## 2 Camera moves: the 22 [mv]

**Turning** (camera stays, one plate moves) vs **travelling** (camera moves, near/far shift = parallax) [mv pairs]: pan sweeps / truck races near past far; tilt = shoes to face / pedestal = rise level; zoom enlarges all / dolly slides near past the edges; crane arcs / pedestal goes straight up. Seal every clause (start→end, speed, what holds): "pan right" alone never stops [in; rv].

| # | Move (group) | AI prompt clause | Web |
|---|---|---|---|
| 1 | Static (A stays) | "locked off; only action moves" | subject only |
| 2 | Pan | "fixed camera pans left A→B" | S: translateX ≲10% [SF]; 3D: rot.y |
| 3 | Whip pan | "whips left A→B, blur, settles sharp" | B: baked smear [pipe§4.1]; no animated blur [IW 3] |
| 4 | Tilt | "in place, tilts up boots→face" | S: translateY; 3D: rot.x |
| 5 | Zoom | "static camera, slow zoom in" | S: scale() = `lz` [dr] |
| 6 | Rack focus | "focus on A, racks to B" | P: crossfade sharp/soft plates (DOF unbuilt [dr]) |
| 7 | Push in (B travels) | "pushes in, parallax, no zoom" | P: scale by depth `lz`+`pz` [dr; SF]; 3D: camera z |
| 8 | Pull out | "pulls back, reveals X, ends wide" | 7 reversed; scroll-down = reveal |
| 9 | Truck | "trucks right, parallel to X" | P: layers translateX at different rates; small on a still [SF] |
| 10 | Pedestal | "rises level, no tilt" | P: occluder down, subject up |
| 11 | Tracking | "follows from behind at 2 m" | 3D: chase a moving look target on a curve [ink§8] |
| 12 | Orbit | "half circle, constant distance" | 3D only [SF]: circle round a pivot [ink§7] |
| 13 | Handheld (C texture) | "restrained, slight bob" | B; fake = noise, off if reduced motion [IW 12] |
| 14 | Gimbal follow | "smooth follow, inertia, no cut" | 3D: lerped follow |
| 15 | Crane / jib (D route) | "rises on an arc, ends high wide" | 3D: quadratic Bezier [ink§7-8]; a still tears [dr] |
| 16 | Drone / aerial | "forward 20 m up, lens 30° down" | 3D: `CatmullRomCurve3` path [TG]; or top-down plate |
| 17 | POV (E viewpoint) | "first person 1.7 m, hands at bottom" | P: fixed hands + phone layer |
| 18 | FPV | "3-4 waypoints, bank ≤15°, no roll" | 3D: path + rot.z; one signature scene [DS] |
| 19 | Barrel roll (F horizon) | "rolls clockwise 90° over 5 s, stops" | S: rotate() = `roll` [dr]; 10-20° = unease [mv] |
| 20 | Dolly zoom | "pulls back, lens zooms in, size fixed" | P: raise `pz`, hold `lz` [dr]; 3D: move z + `fov` [TF] |
| 21 | Long take (G time) | "single continuous shot, no cuts" | 3D: camera = f(scroll) [PLAN§5] |
| 22 | Combined | "stage 1; on [trigger] stage 2" | S: two named scroll ranges [IW 6] |

Web: transform + opacity, native scroll, linear scrub [IW 2-4]; CSS `animation-timeline` behind `@supports` [IW 6; W1]; scrubbed film = canvas image sequence [SC§5]; equal layer shifts = a pan or zoom, never a dolly [ink§6]. From a still: push/pull far, truck/pedestal small [SF]; anything entering or seen from the other side = 3D.

## 3 Light and colour

**Three-point:** key = main light, fill = opposite side lifting shadows, rim = separates subject; key:fill ≈2:1 cinematic, 1.5:1 inviting, 1:1 flat [C6]. **Practical** = a source in frame (lamp, window); "single warm light, the rest in shadow" beats "cinematic lighting" [ts Picture]. **Golden hour:** low warm key, long shadows [ink§3.3]; "muted orange warm tones" [V2]. **Warm kitchen:** orange key + practicals, cool window fill; AI turns steam to fog [AI]. **Colour = meaning:** "cold for the journey out, warm for home" [ts Picture]; only `#F7761A` is decided: one hot accent [RH]. **One style across clips:** byte-identical preamble + approved still as frame 0 [SC§4]; same `@character` and ingredient images [O3]; same light direction, palette, set [ink§14.1].

## 4 Composition and continuity

**Thirds + khaali jagah:** subject on a third line, one calm third for the Hinglish headline (HTML) [PLAN§5; ts Picture]. **180° rule:** camera stays on one side of the line between two subjects; a reverse cut "disorients" though the evidence is limited, so cross on purpose: arc across in-shot, buffer or head-on shot [C3; C4]. **Eyeline:** a look off-screen cuts to what is looked at [C2]. **Screen direction:** left→right stays left→right [C4]; AI clips flip it: write "moves from frame left to frame right" [ts Space]; house rule: progress = left→right, bottom→top (Scan, Order, Kitchen, Serve, Bill [RH]). **Match cut:** link by shape, motion or sound [C5]; ours: square QR → square viewfinder → square menu card → round plate, same screen position.

## 5 Transitions

| Cut | Use | Clip / web |
|---|---|---|
| Hard cut | between takes, on an action or sound [pipe§4.1; ts Story] | instant swap |
| Match cut | seamless jump in place or time [C5] | last frame of A = first of B / shared element held |
| Whip / smear | hides a join: 4-6-frame smear [pipe§4.1; M05, M16]; no flash [sk House defaults] | B / baked sprite, no animated blur [IW 3] |
| Dissolve | time passing, soft link | opacity crossfade, also the reduced-motion path [IW 12] |
| **Object-carried scroll step** | one object crosses the seam while text scrolls away: A's sauce thread hangs into the cream band (#40-#63); C's stream keeps falling as the headline leaves (#169-#183) [pin-a; pin-c; checked by eye] | fixed canvas layer, progress = scroll, text over and under [pin-a Take 3-4; pin-c Take 1]; ours: QR → chit → plate |

## 6 Pacing (ruko, phir chalo)

- **Hold, move, hold: the 3 pins at frame level** [pin-a; pin-b; pin-c]: A = hold 0.97 s, steps 0.6-1.1 s, one 1.8 s ballet, hold 0.9 s (moves = 42% of frames); B = relay, per dish ~0.85 s flip + ~0.3 s settle + 1.1-2.0 s hold; C = scroll never stops, peaks rise 2.1 → 3.5 → 5.2. Next text shows 130-230 ms early [pin-a]. ms describe video, not scroll: copy the grammar [DEC D-A08].
- **Ek cheez, ek waqt:** one hero moves, the rest is slow drift [SC§2; DS]; A and C move 3-4 layers per step but one object crosses each seam [pin-a; pin-c].
- **Beat grid:** beat = 60/BPM s, bar = 240/BPM s, last cut or title on a downbeat [sk W1]; 120 BPM: 2 s bar, 8 s = 4 bars.
- **Lengths:** generated moves under ~1 s read as cuts: 0.8-1.2 s [ink§6] (Seedance; Veo/Omni (U)). Our 8-s clip: hold ≥1.5 s, one 3-5 s move, hold ≥1.5 s, trim on the beat [in]; shorten toward the climax, CTA after the payoff [ts Time; pin-a; pin-c].

## 7 The 8-second clip grammar (Omni / Veo)

**Facts.** Omni 1.2 Flash: 3-15 s (default 10), first/last frame + extension 3-10 s, 9:16 or 16:9 [O2]. Veo 3.1 Lite: 4/6/8 s, 24 fps [V2] (API page; Flow UI (U)).
1. **One moment, one move, no cuts unless asked** (two max, with a trigger) [sk Rules; in]. Omni defaults to multi-shot: write "In a single continuous shot, no scene cuts" [O2; O1]; Veo timestamps [V1] only to time actions inside one shot.
2. **First/last frame:** define the opening frame, name the move, say what the last frame reveals [O1]; Flow: Video → Frames [O3] (Omni web only [AI]). Loop = last equals first (U); autoplay ≤5 s or add a pause [DS].
3. **Chain:** clip N+1 starts on clip N's last frame [in; O3]; same preamble, light, screen direction [rv]; end on a ≥1.5 s hold. A move failed twice? Build it in three.js.
4. **Text never generated:** AI signs are gibberish [AI]; Hinglish is DOM text [DS] (Omni text [O1]: (U) for Hinglish). Even the QR: blank card in the clip, SVG QR on top [DEC D-A06].
5. **Watermark crop-safe:** Pro India keeps a visible mark; SynthID + C2PA always [AI]; keep story ≥10% inside every edge so `object-fit: cover` crops its corner (find it on clip 1 (U)); never inpaint; credit "AI-generated / illustrative" [DS].

**Formula** (ours, from [fd] + [V1] + [O1]): `PREAMBLE + size · angle · lens + subject + blocking + ONE move (type, direction, speed, start→end) + light, colour + holds + first/last frame + "single continuous shot, no cuts" + length · aspect`; Veo's own: [Cinematography]+[Subject]+[Action]+[Context]+[Style & Ambiance] [V1]. Negatives: Omni "Do not X" [O2] vs Veo "describe what you want instead" [V1]: A/B test [AI].
**Failure checklist** [rv; AI]: many moves → one · subject vs camera fight → "hold 2 m, size constant" · open-ended move → start, end, stop frame · move + zoom → pick one · food tells: leather meat, plastic sauce, steam→fog, pour/cheese-pull warp, bending hands, growing portion · direction flips, no scale ruler, flat rhythm, no still beat, bad frame 0 → §10.

## 8 Sound (short)

Omni audio is reliable only in English [AI; O2]; Hinglish VO is recorded separately, optional [PLAN§5]. One idea per sentence = one camera beat [ink§4.2]. Music on the beat grid, 10-12 dB under VO [dn]; SFX only on visible actions [ink§12]; web sound opt-in, default muted [PLAN§6].

## 9 Script formats, with one filled example

**Shot-list row** [sk Shot list format]: `# | In (tc) | Beat/purpose | Size · angle · lens | Subject action | Move (type, direction, speed) | Start → end | Holds | Cue | Dur`.

**Beat sheet [dn], "Scan se table tak": 3 clips of 8 s, 24 fps** (f = clip-local frame; Veo 24 fps [V2], Omni (U)); progress runs left→right; VO is sample copy, claims check pending [DS]. **P0** (line 1 of every prompt, byte-identical): "Warm golden-hour neighbourhood restaurant, soft window key from frame left, one saffron-orange practical lamp, matte wood and steel, fine film grain."

| Beat | Time | VO | Picture, frame by frame | On-screen | Captions | SFX |
|---|---|---|---|---|---|---|
| 01 Scan (K1) | 0-8 s | "Table par QR. Phone se scan kijiye." from f36 | OTS medium close-up, eye level, 35 mm. **f0-35** hold (f0 = poster): hand + phone lower-left, blank tent card right third. **f36-131** push in, no zoom; phone rises left→right. **f132-191** hold: phone 20 cm from card, flat orange screen. | "01 Scan" f12; SVG QR + brackets lock f132 | = VO | room tone; shutter tick f132 |
| 02 Kitchen (K2) | 8-16 s | "Order seedha kitchen tak." from f24 | Match cut: orange screen → printer LED, same position. **f0-23** hold. **f24-119** truck right: blank slip slides out f30-60, forearm clips it on the rail f72-96. **f120-191** hold: four slips; no steam, no faces. | "02 Kitchen" f12 | = VO | printer chirp f30; clip click f90 |
| 03 Table (K3) | 16-24 s | "Aur plate aapke table par." ends f96 | Cut on the set-down sound. Top-down 90°, K1's table. **f0-47** hold, empty. **f48-96** plate slides in from frame-left on a sleeved forearm, set down f96. **f110-191** hold = end poster, CTA fades in (HTML). | "03 Table" f12 | = VO | set-down f96 |

## 10 Review checklist (Nolan-style, [ts] + [rv])

1 Three clocks (story, screen, rhythm) set; music on the beat grid [sk W1]. 2 Geography first (a layout shot), staged in depth. 3 One screen direction per sequence (left→right, up). 4 Each shot: what does the viewer learn or feel? Nothing = cut. 5 Hold longer than comfortable before the reveal; one near-silent beat before the peak. 6 A second timeline (old/new way) meeting on the title beat? 7 Light has a source, same direction in every clip; frame 0 is a poster. 8 §7 failure list run on every clip; notes as shot, timestamp, move, direction, start→end, speed, what stays still [dr; sk W6].

## Sources (legend)

`.claude/skills/shot-director/`: `SKILL.md` [sk; W1/W4/W6 = Workflow steps]; `references/` moves [mv], foundations [fd], instructions [in], time-and-space [ts], review [rv], depth-renderer [dr]. `D:\dev\3D-Styles-Pack\ink-story-shorts\`: `ANTIGRAVITY_GUIDE_INK_STORY_SHORTS.md` [ink§n], `INK_STORY_SHORTS_PIPELINE.md` [pipe§n], `antigravity_kit/04_camera_move_strips/` [M05, M16], `skills-reel/DIRECTOR_NOTES.md` [dn]. Repo `docs/website/`: `research/ai-media-tools-2026-12.md` [AI]; `references/pin-a-rosso.md` [pin-a], `pin-b-menu-3d.md` [pin-b], `pin-c-wake-the-beans.md` [pin-c] (dense reads; supersede the first-pass `pins-frame-analysis.md` where it erred); `RESUME-HERE.md` [RH]; `01-decisions.md` [DEC]; `PLAN.md` [PLAN]; `.agents/rules/design-site.md` [DS]; `.claude/skills/` `restonu-site-craft` [SC], `immersive-web` [IW], `still-to-film` [SF], `threejs-fundamentals` [TF], `threejs-geometry` [TG].
URLs (read 2026-12-05): [V1] https://cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1 · [V2] https://ai.google.dev/gemini-api/docs/veo · [O1] https://deepmind.google/models/gemini-omni/prompt-guide/ · [O2] https://ai.google.dev/gemini-api/docs/omni.md.txt · [O3] https://support.google.com/flow/answer/16894016 · [C1] https://www.studiobinder.com/blog/types-of-camera-shots-sizes-in-film/ · [C2] https://www.studiobinder.com/blog/what-is-continuity-editing-in-film/ · [C3] https://en.wikipedia.org/wiki/180-degree_rule · [C4] https://www.videomaker.com/article/12986-screen-direction · [C5] https://en.wikipedia.org/wiki/Match_cut · [C6] https://www.studiobinder.com/blog/three-point-lighting/ · [C7] https://www.adorama.com/alc/language-of-lenses-in-cinematography · [W1] https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations.
