# Flow calibration test (owner, by hand, one afternoon, 34 credits)

Written 2026-12-05 for the owner, who runs Gemini/Flow by hand. Feeds decision D-A10 (film look = bright photoreal-cartoon 3D + ink camera grammar + faceless mannequins, route B). Rules come from `../research/directors-bible.md` sections 7 and 9 and `../research/ai-media-tools-2026-12.md`. Nothing here ships: it is a test of what the tools can do.

## What the test answers
1. Do Nano Banana stills hold a faceless glossy mannequin and a BLANK card tent (no face appears, no text appears on the card)?
2. Does an 8-s first-frame video keep mannequin, phone and light stable, with a calm push-in and not a morph?
3. Omni 1.2 (24 credits) or Veo 3.1 Lite (10 credits): which keeps the look better for the price?
4. G0 #19 said "mix ink story with photoreal-cartoon 3D": Look A (mannequin) or Look B (ink figure inside the 3D set)? He decides by eye.
5. Where does the visible Google watermark sit (we frame so `object-fit: cover` crops it; never inpaint)?

## Step 1: stills (free; Gemini app or Flow > Images; "Redo with Nano Banana Pro" if offered)
Paste **P0** at the start of EVERY prompt, character for character:

> P0: Bright, glossy, near-photoreal 3D animation look with soft physically based materials and small real-world imperfections: fine scratches, fingerprints, a few dust specks, slightly uneven wood grain. Warm golden-hour sunlight enters from a window on frame left; one saffron-orange practical lamp glows in the background; a cool soft fill comes from frame right. Shallow depth of field, background softly out of focus. Matte wood, brushed steel and white glazed ceramic. Fine film grain. Every card, menu and sign surface is blank and screens show only flat colour: no text, no letters, no numbers, no logos, no QR patterns anywhere.

**Still A (Look A, mannequin):** P0 + "Medium shot, eye level, 35 mm lens, side-on. In a warm neighbourhood Indian restaurant, a glossy white glazed-ceramic mannequin sits at the left of a table in profile, facing right. Its head is a smooth egg shape, completely featureless: no eyes, nose, mouth or ears. It wears a plain cream cotton shirt with the sleeves rolled to the elbows. Its right hand holds a modern smartphone near the lower left of the frame, the screen glowing flat saffron orange. On the right third of the table stands a small blank cream card tent on a brushed-steel base. Beside it are a steel water tumbler with fine condensation and a folded paper napkin. The tabletop is warm wood with visible grain and a few faint rings from old glasses. The upper third of the frame is calm, uncluttered space. 16:9."

**Still A2 (last frame; EDIT Still A, do not re-roll):** "Keep everything exactly the same, except: the mannequin's right hand has raised the phone to about 20 cm in front of the blank card tent, screen facing the card, and the camera is closer, a close-up with the phone and the card filling the right two thirds of the frame. The saffron glow of the screen warms the card's surface. Do not add any text or pattern to the card."

**Still B (Look B, ink figure in the same 3D set):** P0 + the same scene and camera as Still A, but the guest is a hand-inked 2D figure instead of a mannequin: a brush-ink line drawing with tapered strokes, an expressive silhouette, flat warm colour fills and only a few strokes for the face, cut out and standing inside the lit 3D set, casting a soft shadow on the table and catching the same window light. Same phone, card tent, tumbler, napkin and wood table. 16:9.

**Still C (hero object, macro):** P0 + "Extreme close-up, 85 mm macro, shallow depth of field: a small blank cream card tent on a brushed-steel base on a warm wooden table, its edge catching the window light, a soft saffron glow from just out of frame falling across the surface, fine paper fibres and one tiny scuff on a corner visible. A blurred steel tumbler behind. 16:9."

Still rules: one change per turn; if it is about 80 % right, EDIT ("keep everything, change only X"); never ask for text or a QR on the card (we add the QR later as SVG over a blank card); download the largest PNG.

## Step 2: pick A or B by eye, then two clips (Flow > Video > Frames to video; 16:9; 8 s; 720p)
First frame = the chosen still, last frame = its edited version (A2; for Look B make the same edit on B). Same prompt for both runs (swap "mannequin" for "ink figure" if you chose B):

> P0 In a single continuous shot with no scene cuts: the camera holds still for the first 1.5 seconds on the side-on medium shot. Then it pushes in slowly and steadily, with no zoom, while the mannequin raises the phone from the lower left toward the blank card tent over about 4 seconds, ending in a close-up with the phone about 20 cm from the card and its saffron glow warming the card's surface. The final 1.5 seconds hold still. The mannequin's head stays smooth and featureless throughout, the card stays blank, and nothing else moves. Quiet room tone only, no music and no speech. 8 seconds, 16:9.

- Run 1: **Omni 1.2 Flash**, 8 s, 720p = 24 credits. Run 2: **Veo 3.1 Lite**, 8 s, 720p = 10 credits. Total 34 of the 50 daily credits. Do not re-roll more than once today.
- Download the ORIGINAL file of each clip (not a screen recording).
- Timing: Flow's help page says video generation can be slow or blocked at peak hours, about 19:30-22:30 IST (`../research/free-ai-media-tools-2026-12.md` section 1.1, source F1). On Pro it should still work, but if a clip hangs, make the clips in the morning; the free stills are never affected.

## Step 3 (added after the D3 judges, `../strategy/concepts.md`): one 9:16 version, because the phone is the main screen
The film concept needs native 9:16: a centre crop of a 16:9 720p clip is only about 405 px wide. So, after Step 2 (or instead of the second 16:9 clip if credits are short):
- Make **Still A in 9:16**: edit Still A with "keep everything, change only the aspect ratio to 9:16 (vertical), keep the mannequin, the blank card tent and the phone fully inside the frame with 10% margin on every side", or run the same prompt with "9:16" at the end.
- Make ONE **9:16 clip with the better model of Step 2** (Veo 3.1 Lite = 10 credits, Omni 1.2 = 24), same first/last-frame prompt. Total for everything: 34 + 10 = 44 of the 50 daily credits.
- **Tell me where the visible Google watermark sits** in the 9:16 clip (which corner, roughly how big). We frame so the story stays 10% inside every edge and `object-fit: cover` crops the mark; nothing is ever inpainted.

## What I will check (frame by frame with the Frame Lab)
Head stays featureless in every frame; card stays blank (no invented text/QR); hand and phone shapes stable; tumbler and condensation do not morph; light direction constant; push-in smooth, no snap or wipe; hold at both ends; exposure and colour do not drift; watermark corner; grain; cadence (24 or 30 fps).

## Send me
The files in `C:\Users\MILAN\Downloads\flow-test\` (stills A, A2, B, C as PNG; the two MP4s), plus one line each: which model, credits shown, attempts, how long it took, and whether Look A or Look B feels right to you. I write `../references/flow-calibration-result.md` with a verdict: Look feasible / adjust the prompt / fall back to ink 2D plates + coded 3D objects (three.js for the QR tent, phone, chit).
