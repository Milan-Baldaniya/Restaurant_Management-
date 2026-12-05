# Flow calibration stills (a, a2, b, b2, c)

<!-- Evidence: file + pixel region (x, y in the 1672x941 source, read from crops, +-15 px), a number I measured, or UNVERIFIED. Crops, corner tiles and difference maps are in .research-tmp/stills/ (git-ignored); no owner image is copied into git. 2026-12-05. Fact-checked the same day (last section): numbers marked "re-measured" were redone from the PNGs in that check, with scratch scripts kept outside the repo. -->

**Verdict (seedha):** all five hold at 1x; the set (wood, steel, ceramic, window light) is the strongest part. Four facts change the plan. (1) The stills are **not Nano Banana**: every PNG carries an OpenAI C2PA manifest (ChatGPT, gpt-image; the owner has ChatGPT Plus, `00-owner-brief.md` line 49), and the clip's C2PA store carries the manifests of b.png and b2.png. (2) **No visible watermark** on any still. (3) Look B is Look A with the figure swapped, but not the same plate: B is graded redder and the a2-to-b2 pair redrew parts of the set. (4) **The owner chose Look B** (D-20: A felt without "human texture", B shows "thode bahut emotions"), so my earlier "pick A" is withdrawn. B's drawn face is the classic AI-illustration tell, its skin, screen and wood are one orange, and a centre 9:16 crop cuts the face away: this page now says what B costs and how to make it safe.

## Facts

| File | Pixels (aspect) | Bytes | 4 corners at 3x | C2PA created (UTC, 2026-12-05) |
|---|---|---|---|---|
| a.png | 1672x941 (1.777) | 1,945,458 | clean | 11:16:05 |
| a2.png | 1672x941 (1.777) | 1,954,686 | clean | 11:18:38 |
| b.png | **1671**x941 (1.776) | 1,936,694 | clean | 11:21:57 |
| b2.png | 1672x941 (1.777) | 2,062,609 | clean | 11:25:38 |
| c.png | 1672x941 (1.777) | 2,106,390 | clean | 11:23:31 |

- **Format:** 8-bit RGB PNG (colour type 2), no alpha; the only chunks are IHDR, caBX, IDAT and IEND, so no colour profile (sRGB assumed, UNVERIFIED); b is one pixel narrower, so crop all five to one box before pairing.
- **Watermark:** none in the 20 corner tiles (240x135 px each, 3x, all viewed): no star, sparkle or text; the only marks are a small black speck on the table at ~(1473,851) in a2 and ~(1465,848) in b2. SynthID-type marks are invisible, so "none seen" is all I can say.
- **Provenance:** each file has a `caBX` chunk = a C2PA manifest: generator "OpenAI Media Service API", softwareAgent "ChatGPT" version "gpt-image", three actions `c2pa.created`, `c2pa.converted` and `c2pa.watermarked.unbound` (invisible), signer "OpenAI OpCo, LLC"; no Google, Gemini, Imagen or Nano Banana string anywhere in the five files; manifest times are 10-42 s before the save times (16:46-16:55 IST); signature unchecked. The owner has ChatGPT Plus (`00-owner-brief.md` line 49; D-05), which fits OpenAI-made stills. So the Nano Banana half of the brief is untested.
- **Clip link:** video.mp4 (encoder "Google") carries eight C2PA manifests, in file order: b.png's (`urn:c2pa:819cafc6...`), a Google "opened, transcoded PNG to JPEG" step, b2.png's (`urn:c2pa:6e598724...`), the same step for b2, then "Created by Google Generative AI" (the two JPEGs as inputs) with "Added imperceptible SynthID watermark" and "Added visible watermark", two "Edited by Google Generative AI" passes (each with SynthID) and last "Resized by Google Generative AI" (the active manifest). a, a2 and c are not in it. No Veo, Omni, Flow or Gemini string in the file, but the pixels carry a white "Veo" wordmark bottom right (x ~1864-1895, y ~1041-1055 in #1 at 0 ms, #96 at 3958 ms and #190 at 7875 ms, viewed at 8x): the Veo family is visible, the tier stays UNVERIFIED (`flow-calibration-clip.md`).

## Prompt adherence

Against the wording in `assets/flow-calibration-test.md`, not what the owner typed (not received).

| Item | Look A (a, a2) | Look B (b, b2) | Evidence |
|---|---|---|---|
| Faceless head | PASS: smooth egg, no eyes, nose, mouth, ear | n/a; face fully drawn (ear, brow, eye, nose, lips, stubble), not "a few strokes" | a.png x 240-515, y 25-350; b.png x 200-560, y 40-380 |
| Blank card; no text, numbers, logos, QR | PASS: paper tooth only; nothing in full frames or 2-8x crops of phone, card, tumbler, napkin, shirt | PASS | a.png x 1097-1328, y 622-826; c.png x 420-1290, y 35-700 |
| Flat saffron screen | PARTLY: no UI, but a gradient and a crushed blue channel: a (216,105,1) to (254,152,3); a2 (241,124,1) to (254,162,3), brightest 1 % (255,182,16); brand is (247,118,26) | PARTLY: b (254,142,1) to (254,165,1); b2 (254,130,1) to (254,144,1) | re-measured on an eroded screen mask, ends = first and last 10 % of its long axis: a x 806-921, y 561-694; a2 x 813-990, y 219-518; b x 801-923, y 561-695; b2 x 815-995, y 219-507 |
| Warm light left; cool fill right | warm PASS (head lit (246,198,139), shade (190,149,129), arm shadow falls right); cool MISS as a fill (shade still R>B by 62); the cool source shows only as pale-blue pane reflections on head and forearm (specular, no fill) | warm PASS (rim light, long shadow right in b2); cool MISS (b2 mean RGB (168,102,47)) | a.png x 250-290 and 430-470, y 230-290 (re-measured); panes: a.png x 460-491, y 126-154 and x 545-619, y 786-801; a2.png x 430-536, y 720-749 |
| Shallow DOF | PARTLY: background soft (arch 0.8), mid-ground chairs only so-so (2.8, cane texture inflates it), subjects sharp (head 1.8, phone 5.5, card 4.3, tumbler 7.5) | same set | blur-difference score (luma minus Gaussian blur, sigma 1.5, re-measured): arch x 1265-1672, y 190-470; chairs x 740-1000, y 480-740; head x 240-515, y 25-350; phone x 800-940, y 550-700; card x 1100-1330, y 620-830; tumbler x 1350-1485, y 650-810 |
| Matte wood, brushed steel, white ceramic | MIXED: wood glossy not matte; steel brushed (best in c); ceramic reads cream | wood same | a.png x 760-870, y 860-941; c.png x 370-1400, y 645-860 |
| Fine imperfections, grain | PARTLY: scratches only in c; dust specks in c; black speck ~(1473,851) in a2 and ~(1465,848) in b2; no fingerprints seen; no grain (flat-wall residual 0.5 of 255, re-measured) | same | a.png x 900-1060, y 60-160 |
| Phone and edit | a: phone lower-middle (52 %, 66 %), not lower-left. a2: phone beside the card, screen faces the camera, not the card; glow on card yes | same; "same phone" no (slit in a, punch-hole in b) | a2.png x 800-1020, y 205-525 |

## AI tells inventory

| Where | Look A | Look B |
|---|---|---|
| Hands | thumb + 3 finger lobes, little finger hidden, no extra digit (a.png x 735-905, y 635-790; a2.png x 650-980, y 400-740); wrist highlights read as painted-on lines (a2.png x 640-725, y 625-680) | thumb + 3 lobes, 4th finger not drawn or hidden (b2.png x 690-975, y 400-710); the outline is not uniform: it tapers, stroke width p10 2.0 / median 5.6 / p90 8.8 px (b2.png x 700-930, y 560-715, re-measured), heavy on contours, thin on creases; "clean digital line more than brush" is my judgement, not a measurement |
| Phone | slit in a (x 897-902, y 561), punch-hole in a2 (x 944-951, y 221-231); rim and side rocker fine, no brand | punch-hole in b (x 895-900, y 560-565) and b2 (x 943-952, y 220-232) |
| Condensation, chair weave | droplets in one band with a hard top edge (a.png x 1352-1482, y ~695); a2: same ruled edge (y ~520) plus hook-shaped drops inside the band (x 1480-1490, y 518-536; x 1558-1572, y 524-539) that read like pseudo-script; foreground cane = uneven slits at 3-4x (a.png x 20-160, y 660-941) | b2: same hard band edge (y ~521), no hook shapes seen; same cane |
| Plants, lamp, arch pass | no tell at 2-3x (a.png x 440-840, y 0-170; x 530-660, y 345-570; x 1265-1672, y 190-470; re-viewed) | same |
| Shirt | a: seams and buttons fine (x 330-450, y 380-640); a2: creases swapped for a dense embossed crackle (a2.png x 0-420, y 130-610) | ink folds, several float free of seams (b.png x 60-480, y 330-940) |
| Reflections | a pale-blue pane-shaped reflection with a bar between its two panes on the head's right edge (a.png x 460-491, y 126-154, white streaks below to y ~190), and the same blue panes on the forearm. Two readings: a stray window reflection (the only window is frame left), or the cool fill the prompt asked for "from frame right" drawn as a pane. One still cannot settle it: UNVERIFIED. a2 head underside lumpier (a2.png x 390-480, y 200-235) | n/a |
| Face (B) | none | **highest tell:** generic stubbled smile, eye = one closed-eye line (b.png x 451-473, y 247-264), sticker-like outline; skin (250,137,36) at b.png x 762-825, y 715-770 is almost the screen (254,152,1): hue 28 vs 36 deg, saturation 0.86 vs 0.99, wood 22-26 deg (re-measured); same face in b2 |

- **Scale and perspective:** a to a2: card base 231 to 435 px (x1.8-1.9), tumbler height 160 to 290 (x1.8), lamp shade 109 to 131 (x1.2): right parallax for a real dolly-in. The card and the table's far edge (predicted y 632, seen 615) follow one x1.8 map, the head does not (chin predicted off-frame, seen at (470,235)), so the mannequin leans in (inference). b to b2: same camera (tent base from x ~1005 and tumbler edge at x ~1442 in both, read from the full frames; a2 vs b2 is 20.4 dB on the right half, see Consistency).
- **Changed besides the ask:** a to a2: phone slit to punch-hole, shirt texture, head tilt, brighter and more saturated (luma avg 106 to 120, whole frame, Rec.601, re-measured). b to b2: every fold stroke and the hair mass redrawn; shadow far stronger (b2.png x 520-1070, y 760-850); the set behind was redrawn too (see Consistency).

## Look A versus Look B, after D-20

**Decision (D-20, `01-decisions.md`): cast = Look B.** The owner: A felt without "human texture", B shows "thode bahut emotions" (`00-owner-brief.md` line 89). My earlier "A is safer" read scored only AI-tell risk and never scored feeling; that pick is withdrawn. A stays as the fallback if B's face fails a lookalike check.

| G0 verdict (numbers: `00-owner-brief.md` lines 78-83; quotes: `strategy/taste-rules.md`) | Look A | Look B |
|---|---|---|
| #16 photoreal-cartoon 3D, LOVE ("near realistic, needs improving") | photoreal yes; "cartoon" only in the glossy mannequin | same set; the ink figure moves further from realistic |
| #19 ink story, LOVE ("mix with photoreal-cartoon") | no ink at all | the mix, literally: 2D ink in a lit 3D set |
| #20 mannequin documentary, LOVE ("suits QR storytelling") | yes, warm and bright, not the cold doc register | no |

D-A10 as written (ink camera grammar, faceless mannequins) is Look A; B tests the other reading of #19. B is not G0 #15 (flat ink in a painted world, HATE) while its set stays lit and photoreal; a painted set would drift toward #15 (inference).

| Emotion and acting (the owner's reason for B) | Look A | Look B |
|---|---|---|
| Feeling on screen | none by design; only posture (head turned to the phone) | closed-eye smile with a soft brow: quiet contentment (b.png eye x 451-473, y 247-264; smile line x 433-458, y 309-330; brow x 450-495, y 217-234) |
| What is missing | any expression ("no human texture") | gaze: the eye is closed in b, b2 and clip #1 and #96 (viewed), so no eyeline to the phone or the card; one note only (content), no arc in a still (arcs: D-A16 research) |

| Slop tell (`design-site.md`) | Look A | Look B |
|---|---|---|
| 1 glow, 6 gibberish text; 2, 3, 5, 9 | pass: warm motivated light, no text anywhere; rest n/a for stills | same |
| 4 hero fits any product | RISK: phone with a flat screen; only the blank tent says Restonu | RISK, same |
| 7 wrong hands, plastic food | WATCH: 3-lobe hands; no food in any frame, untested | WATCH: ink hand; food untested |
| 8 every section alike | RISK: one amber plate (whole-frame mean RGB a (144,96,60), a2 (162,109,67), c (182,118,61)) | RISK, worse: skin = screen = wood, and the set is redder (b (156,96,49), b2 (168,102,47)) |
| 10 stock-looking | RISK: AI-bistro set, mannequin trope; reads Mediterranean (arch, ficus, cane), only the steel tumbler says India (my judgement) | RISK: "handsome stubbled man in a cafe" trope |

**Make B safe (my judgement, each tied to a measured risk):**
1. **Generic face, no lookalike:** the face is fully drawn although P0 asked for "a few strokes", and it is the stubbled-man trope. Keep the feeling, but no recognisable person and no testimonial reading; the no-lookalike rule in `design-site.md` cannot be checked on stills, so a reverse-image search before any ship is needed (UNVERIFIED, not done).
2. **Eye line:** a beat like "reads the card, then the phone" needs an open eye; test one prompt for it (UNVERIFIED whether Flow holds an open eye for 8 s; it held a closed one, `flow-calibration-clip.md`).
3. **Skin apart from the screen:** re-prompt a browner, less saturated skin (or a cooler key on the face) and re-sample: now skin (250,137,36) against screen (254,152,1).
4. **Grade:** B's set is redder than A's (x >= 1000 mean RGB +10.9, +2.9, -2.0); balance the plate so the frame is not one orange (slop tell 8).
5. **Native 9:16 with the face inside the margin** (next section).

A as the fallback: strong material logic (ceramic reflects the window, arm shadow meets the table) and nothing reads as an AI face; its risk is a faceless figure beside food (untested, no age, region or gender cue).

## Centre 9:16 crop of the character stills (the site is phone-first)

Window = x 571-1100 (529x941) of each still, viewed as a contact sheet. **a:** the whole head (x 240-515) and the card (x 1097-1328) fall outside; hand, phone and lamp stay. **a2:** hand, phone and lamp stay; the head keeps a sliver of its right edge, the card tent its left ~21 % at the base (x 1005-1100 of 1005-1443) and almost none of its face. **b:** the whole head (x 200-560) falls outside; hand and phone stay. **b2:** the face is outside (only the nose tip, x ~575, touches the window), the hair mass shows in the top-left corner; card as in a2. **c:** card face and steel lip fill the window, so c survives as a vertical hero. B's reason, the face, is exactly what a centre crop loses: B needs native 9:16 plates with the face inside a 10 % margin (layout in `flow-calibration-clip.md`, which reports the same loss for the clip).

## Still C as a hero object

- **Texture and focus:** brushed steel with fine scratches and a bevel catch-light is the best surface in the set (c.png x 370-1400, y 645-860); paper tooth is real at 2x, worm-like at 4x; the corner scuff reads as a doodled squiggle (x 1200-1277, y 38-97); foreground wood looks like hammered copper with no grain (x 10-310, y 790-860): keep it soft. Sharpness score (luma minus Gaussian blur, sigma 1.5, re-measured at these regions): steel lip 3.7 (x 370-1400, y 645-860), foreground wood 7.6 (x 10-310, y 790-860), card face 2.4 (x 520-1100, y 200-600), tumbler 0.8 (x 1390-1672, y 70-540), background 0.5 (x 0-420, y 0-170). The earlier 2.9 / 2.7 / 1.0 for lip, wood and card do not reproduce (only tumbler and background do). Soft tumbler and background and a crisp lip hold by eye; "plane on the steel lip rather than the foreground wood" is **UNVERIFIED**: the score rewards texture (grain, bead dots, paper tooth) as much as focus, and an 8x6 grid puts the top cells at the lower-left wood (4.7) and the lip (4.6).
- **Material read:** the card is peach-amber, not cream: (253,190,58) glow side, (252,173,82) centre, (229,167,112) right (c.png x 520-600, 700-800, 1000-1100; y 200-350). A dark QR as SVG sits fine; a paler card needs a cooler key.
- **2x on a phone:** inline 16:9 at ~1080 physical px = 0.65x downscale: crisp. Full-bleed on a 1080x2340 phone (S24 class, viewport UNVERIFIED) = 2.5x from a ~434 px slice (26 % of the width); a 2x crop (c.png x 360-920, y 630-870) still shows brushed lines and scratches. Holds at 2x, marginal at 2.5x. The front panel (~770 px) is wider than the slice, so a vertical hero needs a new 9:16 frame or a three.js build.

## Consistency for a first/last-frame pair

- **a to a2 is a big ask:** x1.8 push, arm raise, head and torso lean, colour drift; PSNR 10.7 dB (right half, x >= 835, re-measured). Good: parallax obeys depth (card x1.8, lamp x1.2) and light direction holds, so a model can move the camera instead of morphing.
- **b to b2:** same camera, but the ink was redrawn, not scaled (strokes, hair mass, beard), so the model must crossfade line work (boil) or morph; face identity holds (hair part, ear, lowered eye, smile).
- **A and B as one set plate:** a vs b is 24.4 dB on the right half (x >= 835) and 27.6 dB for x >= 1000; a2 vs b2 is 20.4 dB and 23.2 dB (the earlier 28 and 23 dB reproduce only for x >= ~1000-1200, the right 30-40 %; re-measured). In the luma difference maps (x4) a vs b lights up the figure and its table shadow only (at x >= 1000, 2.5 % of the pixels have a mean channel difference above 20), but a2 vs b2 also lights chair edges, the arch outline, table highlights and the tumbler's beads (10.7 %): the set was redrawn, not only the figure. B is also graded warmer (x >= 1000 mean RGB +10.9, +2.9, -2.0 for a to b; wall x 700-1000, y 60-160: (138,86,53) to (157,94,54); near table x 700-1000, y 860-940: (162,89,45) to (200,100,32)). So A and B share the set's geometry, but "one empty set plate" needs a re-grade or a fresh plate.
- **Headroom:** both last frames cut the top of the head (a2.png y 0, b2.png y 0); the first frames keep it (a.png y 25, b.png y 40), so the push must invent the crop.
- **The edit missed "screen facing the card":** a2 and b2 show the phone beside the card, so this pair cannot give screen-to-card. Fix the edit prompt (side view, phone 20 cm in front, screen toward the card). Fallbacks (my judgement): a mid keyframe at 50 % of the push, or a 2.5D push of the stills with a crossfade (rung 2, `strategy/self-questioning.md` Q8).

## UNVERIFIED / not analysed

- Provenance rests on C2PA claims; signatures unchecked (no c2patool); a stripped or forged manifest would not show. Invisible marks (OpenAI "unbound", Google SynthID) cannot be detected by me. a2 and b2 are logged `c2pa.created` with no parent link (no parentOf or ingredient string), so whether they were true edits is UNVERIFIED.
- The clip is analysed in `flow-calibration-clip.md`; here I only parsed its C2PA store and viewed #1, #96 and #190. Veo or Omni (tier), the requested aspect and native size stay UNVERIFIED; "Resized by Google Generative AI" hints at a resize, not proof of an upscale.
- The owner's prompts, credits, attempts and time were not received and are not recorded anywhere I could find. His preferred look was received: Look B (D-20).
- Whether the blue pane reflection on the head is an error or the prompted cool fill, and which plane of c.png is sharpest (the blur score rewards texture), are UNVERIFIED.
- No native 9:16 still was supplied (the portrait checks are centre crops and arithmetic on the 16:9 files); nothing viewed on a phone; colours are judged from decoded pixels, not a calibrated display. Not done: lookalike-face check, "reads as Indian restaurant" with Indian viewers, the 5-second memory test.

## Verification (2026-12-05)

Method: an independent checker re-ran the page's claims (PNG chunks, the clip's C2PA store, the 20 corner tiles, pixel statistics); I then re-looked at all five stills and at clip frames #1, #96 and #190, redid the numbers with numpy and OpenCV (scripts outside the repo, not committed) and read `01-decisions.md` and `00-owner-brief.md`. The checker's verdicts are data: where my numbers differ from the checker's, the table says so.

**Counts: 12 claims checked = 8 confirmed (5 of them with a corrected detail), 2 corrected, 2 unclear (now tagged UNVERIFIED).**

| # | Claim | Verdict | Evidence and what changed |
|---|---|---|---|
| 1 | Sizes, bytes, PNG format, OpenAI C2PA in all five, times | confirmed, detail fixed | Parsed the chunks myself (only IHDR, caBX, IDAT, IEND); no Google, Gemini, Imagen or Nano Banana string in any file. Fixed: three actions, not two. Signatures still unchecked |
| 2 | No visible watermark on any still | confirmed | All 20 corner tiles viewed at 3x, plus the five full frames: no star, sparkle, logo or text |
| 3 | Clip embeds the b.png and b2.png manifests | confirmed, detail fixed | Re-parsed the store (uuid box, 99,854 bytes at offset 32, eight manifests). Added the full chain and the visible "Veo" wordmark in the pixels (#1, #96, #190 viewed) |
| 4 | Screens are gradients with a crushed blue channel | confirmed, detail fixed | The old region x 840-900, y 590-680 fits a and b only (a2: forearm); per-file regions added. The page's a2 high end (253,182,16) is the brightest 1 %, not the end mean (254,162,3): the checker's "within 9 levels" holds only if read that way |
| 5 | Slit in a, punch-hole in a2, b, b2 | confirmed | 6x crops of all four phone tops; b and b2 coordinates added |
| 6 | Condensation band with a hard edge; cane slits | confirmed, detail fixed | Viewed at 5x and 3x; a2's hook-shaped drops added |
| 7 | Hands: thumb + 3 lobes, no extra digit; B outline "thick uniform" | confirmed, detail fixed | Viewed at 3-5x. "Uniform" is wrong: B's outline tapers (2.0 / 5.6 / 8.8 px); "clean digital line" stays a judgement |
| 8 | B's face is the highest tell; skin is almost the screen | confirmed | Viewed at 3-4x, colours re-sampled; added that the eye is a closed-eye line |
| 9 | Window reflection on the head has no window on that side | unclear, now UNVERIFIED | Both readings given (stray window or prompted cool fill); one still cannot settle it |
| 10 | PSNR a vs a2 10 dB, a vs b 28 dB, a2 vs b2 23 dB (right half) | corrected | Right half: 10.7, 24.4, 20.4 dB; 28 and 23 appear only for x >= ~1000-1200. "Shows only the figure" holds for a vs b, not for a2 vs b2 |
| 11 | Still C sharpness: lip 2.9, wood 2.7, card 1.0, tumbler 0.6, background 0.4 | unclear, now UNVERIFIED | At the named regions: 3.7, 7.6, 2.4, 0.8, 0.5; only the two soft zones match; the metric rewards texture, so "plane on the lip" is not supported |
| 12 | "Preferred look not received"; "My pick: A" | corrected | Stale: D-20 (cast = Look B) is on record; the A-versus-B section now says how to make B safe |

**Added (the checker's "missing" list, all done):** (1) emotion row and the "make B safe" list; (2) the centre 9:16 test of the character stills; (3) the grade shift and "a2 vs b2 is not figure-only"; (4) the cool source seen only as specular blue panes; (5) the clip's full provenance chain, the "Veo" wordmark and the cross-link; (6) number nits: the "one amber plate" range did not reproduce (whole-frame means now listed per still), luma 107 to 119 is 106 to 120, b2 mean (170,103,44) is (168,102,47), lit and shade head values re-measured; (7) source nits: G0 numbers #15, #16, #19, #20 live in `00-owner-brief.md` lines 78-83, not in `strategy/taste-rules.md`, and the owner's ChatGPT Plus line (line 49) is now cited.

**Not re-measured by me:** the scale and perspective numbers (card base, tumbler, lamp; the checker reproduced them within 4 px) and the card colours in c.png (the checker reproduced them). **Still open:** signatures (no c2patool), the lookalike check, the Veo tier, the owner's prompts, credits and attempts.
