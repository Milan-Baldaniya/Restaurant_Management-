# Food image library: the prompt pack (v1)

Goal: about 120 dish pictures in ONE style, so that when a restaurant owner picks "Dosa" the picture is set automatically (no photo upload). The app crops each picture into a circle, so every picture must be a **square 1:1, top-down shot of one round vessel that fills almost the whole frame**.

The dish list (key, names in English, Hindi and Gujarati, the line to paste) is in [`image-library-dishes.md`](image-library-dishes.md). The code that will use the pictures comes later (Phase A of the menu upgrade); you can generate the pictures now.

## 1. How to generate (Gemini / Flow images, or ChatGPT Images)

1. **Lock the style with one dish first.** Make only **Masala Dosa** (row 55). Redo it until you like it. This one picture decides the look of all 120.
2. **Use it as a style reference for every other dish.** Attach the approved Masala Dosa picture to the prompt and add this line at the end: *"Match the camera angle, the lighting, the background and the proportion of the vessel to the frame of the attached image exactly. Only the dish and the vessel change."*
3. **One dish = one prompt = one image.** Do not ask for a grid of 12 dishes in one picture. Do 15-20 in a sitting; start a fresh chat after about 20 so the style does not drift (attach the Masala Dosa picture again).
4. **Save each picture as `<key>.png`** (the key column of the dish table, for example `masala_dosa.png`, `paneer_tikka.png`) in a folder `library-source/` (git-ignored). Do not rename, crop or edit the pictures; the processing script does that.
5. **Do not use the visible watermark.** Keep the picture as the tool gives it; Gemini's corner sparkle is cropped by the script (the dish fills the frame, the corner is background). If a tool puts text or a logo on the dish, regenerate.

## 2. The STYLE block (paste before every dish line; do not change a word)

```
STYLE:
Professional top-down food photograph, exactly 90 degrees overhead, perfectly
centred, square 1:1, 1536x1536 px. The dish is served in ONE perfectly round
vessel (a round stainless-steel plate, a round white ceramic plate or bowl, or a
round steel tray, whichever suits the dish) whose rim fills 94-96% of the image
width, so the round rim almost touches all four edges of the square. Small bowls
(katori) may stand ON the same plate, nothing may be outside it.
Background: one flat, plain, matte dark charcoal-brown surface (#1C1714), with no
texture, no table, no cloth, no props, no cutlery, no hands, no steam or smoke, no
text, no logo, no watermark. Soft, even, diffused studio light from the top-left,
a gentle natural shadow just under the vessel rim, true-to-life colour. Real,
slightly imperfect food: natural sauce drips, real char marks, natural glossy
highlights, an honest portion like a real Indian restaurant plate, appetising.
50 mm lens look, sharp focus across the whole dish, no blur, no vignette, no HDR,
not an illustration, not a 3D render, not a painting.
Avoid: extra plates, spoon, fork, hand, text, steam, wooden table, tilted angle,
perspective, cropped rim, oval plate, dark vignette.
```

Then the dish line, in this form:

```
DISH: <English name>: <the line from the table>.
```

Then (from the second dish on) the style-reference sentence of step 2.

## 3. Rules that make the pictures usable

- **Always round.** Even long things (dosa, naan, roti, paratha) are on a round plate. The app crops to a circle; an oval or square plate would be cut.
- **Drinks and cups:** the glass or cup stands in the centre of a large round steel tray, and **the tray** is the vessel (it fills 94-96% of the frame). The dish table says so in each drink line.
- **Pizza and burgers:** the pizza sits on a round steel pizza tray; a burger sits in the centre of a round plate with fries beside it (seen from above, so the top of the bun with sesame shows).
- **One look, one light.** Light from the top-left, a soft shadow under the rim, the same dark background. If a picture has a different background colour or a hard shadow, regenerate it.
- **Honest food.** No glitter, no fantasy garnish, no impossible portion size. If the tool invents an ingredient that is not in the line (for example a cheese pull on a dosa), regenerate.
- **No faces, no brands, no packaged products** (no cola bottle labels, no logos on cups). Veg and non-veg must be obvious from the food itself (the app also shows the green or red mark).
- **Spelling does not matter** inside the picture, because there must be no text at all.

## 4. What happens to the pictures next (so you know what to expect)

`scripts/library-process.mjs` (built in Phase A of the menu upgrade) reads `library-source/<key>.png` and checks each picture:

1. it is square and large enough (at least 1024 px);
2. the round vessel covers at least 90% of the width, and the four corners are the flat dark background;
3. the picture is not too different in brightness from the others.

Then it makes a 512 px WebP (about 25 KB) in `public/food-library/<key>.webp` and a **contact sheet** (all pictures in one image). You look at the contact sheet and approve it before anything ships. A picture that fails a check is listed by key, so you only regenerate those.

## 5. Order to generate in (so the most useful dishes are ready first)

1. Masala Dosa (the style picture), then the rest of the **South Indian** group;
2. **Punjabi / North Indian** veg and the breads and rice;
3. **Street food and snacks**, **Gujarati**, the **thalis**;
4. **Chinese and soups**, **fast food**;
5. **Beverages** and **desserts**;
6. **Non-veg** last (so a vegetarian restaurant is fully covered earlier).

## 6. Things to remember

- These are AI pictures, so a dish can look a little different from the restaurant's real one. The guest menu will say "Photos are for representation" when a library picture is used, and an owner can always upload their own real photo instead.
- If a tool's terms ask you to label AI images, keep that label out of the picture itself (the app shows the note instead).
- The 120 keys in the dish table are fixed; if you want a dish that is not in the list, tell me and I add a row, so the picture's file name and the app's list stay the same.
