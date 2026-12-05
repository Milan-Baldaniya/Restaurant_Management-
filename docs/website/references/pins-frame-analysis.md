# The three Pinterest videos, read frame by frame (first pass, 2026-12-05)

> **Superseded.** The dense, challenger-verified pages are `pin-a-rosso.md`, `pin-b-menu-3d.md` and `pin-c-wake-the-beans.md` (first-pass timings here were wrong in several places, for example pin A has four scroll moves, not one). Kept as history; do not quote numbers from this page.

**How this was read:** `scripts/framelab/framelab.mjs prepare` downloaded each MP4 (URLs in `pins-dribbble-and-sites.md`), extracted EVERY frame at 480 px (kept in git-ignored `_frames/<id>/f/`), computed a motion-energy curve (mean absolute difference of consecutive frames, `d`, in `energy.csv`) and built overview sheets (every 7th / 8th / 14th frame). I looked at all overview sheets. **Evidence below = frame number `#n` and ms.** This is the OVERVIEW pass (233-333 ms apart); the dense ms windows (every frame around each move) and the challenger check are still to do in R2, so timings are +-1 sample step. Tag: everything here is `observed` unless marked `inferred`.

| Video | Size / fps / length | Frames | Mean `d` | Peak `d` (frame, ms) | Audio |
|---|---|---|---|---|---|
| A ROSSO (`pin-a-rosso`) | 720x1280, 30 fps, 7.77 s | 233 | 2.75 | 10.78 (#83, 2733 ms) | yes (not analysed) |
| B Menu to 3D (`pin-b-menu-3d`) | 720x720, 24 fps, 11.55 s | 277 | 3.95 | 16.29 (#217, 9000 ms) | yes |
| C Wake the Beans (`pin-c-wake-the-beans`) | 720x1280, 60 fps, 8.27 s | 496 | 1.03 | 5.19 (#394, 6550 ms) | yes |

All three are a laptop (A, C) or a menu (B) filmed on a table; the website/menu content is the subject. **All three are AI-generated concept clips (inferred from gibberish/typos: A nav "ROUSTOBUS/CAOOHOGES", labels in the ballet; B "BRONCH FAVOURITE", "SIONATURE DRINK").** The structure is still a real, copyable design pattern.

## A. ROSSO (Ennomark): 3 scroll sections, ONE object carried through all of them
- **0-933 ms (#1-#29), hold:** section 01 "THE TWIRL", burgundy hero, headline "LOVE AT FIRST TWIRL.", a fork with spaghetti + shrimp + basil overlapping the headline; vertical "SECTION 01", pagination dots, pill CTA. `d` 0.4-0.56 = only a slow float.
- **1167-1633 ms (#36-#50), move 1:** page scrolls; a cream band rises from the bottom with the label "THE TWIRL"; **sauce drips from the spaghetti down through the band** (#43 d=7.2, #50-#57 drip) = the object crosses the section boundary.
- **1867-2567 ms (#57-#78):** headline slides up behind the nav; "A LITTLE BIT OF EVERYTHING." appears bottom-left; strands lengthen.
- **2667-2867 ms (#81-#87), the biggest move, d 9.6-10.8:** burgundy collapses to a thin top band; a long ribbon of spaghetti falls into the cream section; tomato, shrimp, basil, mussel appear.
- **3033-5367 ms (#92-#162), "THE INGREDIENT BALLET", sustained motion d 1.2-3.5 (about 2.3 s):** the spaghetti is a helix; ingredients orbit it; hairline leader lines with labels (the label text is gibberish: AI). The nav centre label changes to "THE INGREDIENT BALLET".
- **5600-5833 ms (#169-#176, d 6.9 -> 5.3), move 3:** the helix collapses; ingredients fall into a plate rising from the bottom; headline "THE MASTERPIECE / YOUR TABLE IS WAITING." with "03".
- **6067-6767 ms (#183-#204):** plated dish settles; **"RESERVE A TABLE" outlined pill slides up at #197 (6500 ms, d=4.9-8.9)**; **7000-7700 ms hold (d 0.2-0.6).**
- **Rhythm:** hold 0.9 s -> move 0.5 s -> drift 1 s -> big move 0.3 s -> orbit 2.3 s -> move 0.3 s -> settle + CTA at 84% of the length -> hold 1 s. Colour: burgundy -> cream -> cream. Type: serif caps + a small sans for body/nav.

## C. Wake the Beans (aKash): the same device in coffee (cleanest, 60 fps)
- **0-933 ms (#1-#57), hold:** "WAKE THE BEANS" (giant serif, left), big coffee bean top-centre, beans falling into a glass beaker, "1 / Specialty Coffee".
- **700-1167 ms (#43-#71):** the bean **cracks open into two halves like wings** (`d` 0.12 -> 0.94); beans pour.
- **1400-2567 ms (#85-#155):** espresso starts at #99 (1633 ms), beaker fills, a brass tap appears; short holds (d 0.05-0.27) between bursts (#85 d=1.93, #155 d=2.4).
- **2800-3033 ms (#169-#183, d 3.5 -> 2.6), scroll to section "2":** headline leaves; **the coffee stream keeps falling from the beaker spout while a kettle pours from the right edge.**
- **3267-5367 ms (#197-#323):** the stream drops into a ceramic V60 dripper; headline "LET IT BLOOM" enters bottom-left at #239 (3967 ms, d=2.17); drip into a carafe (holds d 0.06-0.2).
- **5600-5833 ms (#337-#351, d 3.5-4.1), scroll to section 3:** the carafe tilts and pours; **a coffee helix/splash forms (#379-#421, 6300-7000 ms)**.
- **7000-7467 ms (#421-#449):** latte cup with art enters; "MAKE TIME TASTE BETTER."; marbled coffee background.
- **7933-8167 ms (#477-#491):** three label cards (ORIGIN, ROAST, FLAVOR) pop in around the cup, slightly rotated; hold.
- **Rhythm:** about 2.8 s per section = 1.5-2 s hold/drift (d 0.05-0.3) + 0.6 s move (d 2-5). Per-section numbered markers (1, 2, 3) + 2-4 word imperative headlines.

## B. Menu to 3D (VisionCanvas, an AI-video prompt library): a menu where dishes rise off the page
- **0-667 ms (#1-#17):** closed black leather menu "EMBER & OLIVE" on a round dark-wood table in a dim restaurant (candles, glasses in the bokeh); slow push-in (d 0.8-1.8).
- **1000-2333 ms (#25-#57, d 4.5-8.7):** the cover swings open on its hinge; "TRUFFLE TAGLIATELLE $18.50 CHEF'S SPECIAL" on the right page; **the plate on the left page scales up out of the paper (a flat print becoming a 3D plate)** (#41-#57).
- **2667-3667 ms (#65-#89):** steam appears over the dish (volumetric).
- **4000-4667 ms (#97-#113, d 7.9-9.7):** a page turns (right to left) to "EGGS BENEDICT $14.50"; the yolk runs (#129-#145, 5333-6000 ms).
- **6667-7333 ms (#161-#177, d 9.3-10.7):** next page: "FISH & CHIPS $17.90". **9000-9667 ms (#217-#233, peak d=16.3):** last page: "RUBY CITRUS FIZZ $8.50".
- **Rhythm:** per dish a 0.6 s page-flip then 2.5 s hold with steam; 4 dishes in 11.5 s. One production cut: #217 (the last flip is the largest motion).

## What transfers to a website (and what does not)
1. **Object metamorphosis across sections (A, C):** one hero object persists and changes state (twirl -> ingredient ballet -> plated dish; bean -> stream -> dripper -> helix -> cup). On the web: a fixed layer (canvas/three.js or a scrubbed WebP sequence) whose progress follows scroll, with section text scrolling over/under it. **Our candidate:** the order's journey (QR pixels -> menu -> chit -> plate -> bill) as the persistent object.
2. **Rhythm = hold, move, hold** (holds `d` < 0.6 for 1-2.5 s; moves 0.3-0.6 s at `d` 2-10; one orbit/ambient phase of ~2 s at most). Not "everything moves all the time".
3. **Boundary crossing:** the object overlaps the seam between sections (drip, stream, falling ribbon), so sections feel like one scene.
4. **Section grammar:** numbered markers + a short imperative headline + a label in the nav; a CTA pill arrives late (A: 84% of the length) after the payoff.
5. **Type + colour:** giant serif caps overlapped by the object; one saturated field (burgundy) then cream; hairline callouts for "exploded" views (A).
6. **Menu page-flip (B):** a hinge/page-turn in 3D (CSS 3D or three.js) with the dish scaling out of the page is a strong "menu comes alive" gesture for a QR-menu product.
7. **Does NOT transfer:** the AI-made morphing (helix, liquids) and gibberish text; the laptop-on-a-desk framing (a marketing trick, the site itself must be the thing). Any ms-curves measured here describe video, not scroll: use the grammar (holds/moves), not the numbers.

## Next (R2)
Dense windows around each move (every frame, 33-40 ms), zoom crops on the object edges, the audio track (sound design), a challenger check of 10-15 claims, then the same pass for Dribbble 24766664 (needs the owner's file) and the style-pack reels.
