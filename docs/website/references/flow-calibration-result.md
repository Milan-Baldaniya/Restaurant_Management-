# Flow calibration: the verdict (his stills a, a2, b, b2, c and the 8-s clip made from b/b2)

2026-12-05 · reads `flow-calibration-stills.md` and `flow-calibration-clip.md` (both fact-checked: each ends with a Verification section; numbers below are theirs, not new measurements) · feeds D-A18, `../design/storyboard-counter-saaf.md` and R6's N0-N4 test (`../research/film-direction-v2-emotion.md`).

**Verdict in one line:** Look B works as a still-and-plate maker, not as a finished clip, and a 16:9 render must never be centre-cropped to 9:16: every character beat has to be made native 9:16, with the face inside the margins and the bottom-right corner empty.

| Question | Answer (evidence page) |
|---|---|
| Does Look B (ink figure in the lit set) hold up? | Yes as a plate: six random clip frames and all five stills read as finished stills; the face identity held for the whole 7.9 s; the set, light direction and the brushed-steel and paper material in c.png are the best in the set. Not as a clip: it is an unplanned push with haloed ink edges, an ambiguous hand (frames 43-78), a music-like bed, a Veo mark and end frames that were not honoured (clip page, "Verdict"). |
| Where is the visible Veo watermark? | Bottom-right, about 24 px from the right and bottom edge in the end frame; hidden on the napkin in frames 114-148 and faint again from 149 (clip page, Verification). Keep the story 8-10% inside every edge; never inpaint it (D-A13, design-site.md). Its position in a native 9:16 render is UNVERIFIED: check it on the first N1 take. |
| 9:16 centre crop of the 16:9 files | The story dies: the whole head is outside the 607x1080 window at the start, middle and end of the clip, and outside the 529x941 window in stills a, b (and b2); phone and hand stay, the card keeps a sliver. Only c.png survives as a vertical hero (stills page). So: native 9:16 first frames, head 22-29% of the height. |
| Loop or chain? | No seamless loop (x2.2 growth); ping-pong works as reverse play. It ends moving (about 10%/s at 7.5 s, about 4%/s over the last 3 frames), so the next clip starts from rest: hide the stop-start behind a scroll hold. Both ends drifted from their stills (SSIM 0.52 and 0.46; 0.63 and 0.59 with another SSIM), so chaining compounds drift: one clip only, UNVERIFIED beyond it. |
| Scroll-scrub as frames | Yes: one I-frame only, so `<video>` seek-scrub stalls; extract WebP frames at 24 fps for the lift, 12 fps is enough elsewhere. Any random frame is clean at 2x. |
| Emotion | The face is a closed-eye smile with a soft brow: one note, no gaze, no arc; an open eye held for 8 s is UNVERIFIED (R6, N1). |
| Palette risk | The set is one amber plate; skin, screen and wood are one orange (skin 250,137,36 against screen 254,152,1): add a cool counter and a Monk-swatch skin (R6 fixes 1-2). |
| First/last-frame pairs | a to a2 changes camera 1.8x, arm and head; b to b2 keeps the camera but redraws every stroke (line boil); both last frames cut the top of the head. Compose the LAST frame first, keep the pair close (R6). |

**What this changes for the "Counter saaf" storyboard:** c.png (macro tent) is the usable first-frame reference for H-1/T-3 and the blank card; the owner's 9:16 stills and the empty counter plate have to be generated native (N0, free); the Flow clips are only the three face-led beats (T-2, P-06, Serve) and their first frame is a native 9:16 still; the scrub of the clearing counter is stills and DOM, so none of the clip's weaknesses (halos, drift, the Veo mark) reach most of the film.

**Still to do:** the N1-N4 test (44 of 50 daily credits) on identical native 9:16 frames: where the mark lands, expression hold at 360 px, line thickness at three frames, finger count, Veo 3.1 Lite against Omni 1.2.
