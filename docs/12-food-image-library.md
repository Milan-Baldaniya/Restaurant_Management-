# The food image library: ready-made dish pictures

An owner who adds "Masala dosa" to the menu can pick a ready-made picture instead of photographing the dish. The library is **120 dishes, one picture each**, all in the same style (a top-down shot of one round vessel on a flat dark background), so a menu built from them looks like one set. This page is how the pieces fit together: the pictures, the checks they go through, the catalogue, the name matching, and what the editor does with them (that part comes in the next step). Decision M-12 (`docs/menu/PROGRESS.md`): a picture is **copied into the restaurant's own storage folder** when an owner picks it; there is no shared bucket and no new storage policy.

## Where everything lives

| What | File |
|---|---|
| The 120 dishes: key, English, Hindi, Gujarati, diet, the line that makes the picture (the source of truth) | `docs/menu/image-library-dishes.md` |
| How the pictures are made (the style block, the rules) | `docs/menu/image-prompt-pack.md` |
| The catalogue in code: `FOOD_LIBRARY`, `GROUP_ORDER`, `libraryImagePath(key)`, the types | `src/lib/food-library/catalog.ts` |
| Name matching: `normalizeName`, `matchLibrary` | `src/lib/food-library/match.ts` |
| The picture pipeline (checks, WebP, manifest, contact sheet) | `scripts/library-process.mjs` |
| The measuring helper (Python, opencv) | `scripts/lib/plate_qa.py` |
| The full-size source pictures (git-ignored, stay on the owner's PC) | `library-source/<key>.png` |
| The finished pictures and the manifest (committed) | `public/food-library/<key>.webp`, `public/food-library/manifest.json` |
| Tests | `tests/unit/food-library.test.mjs`, `tests/unit/library-process.test.mjs` |

## The pictures

Each dish is made in an image tool from the prompt pack (the style block, then the dish's line) and saved untouched as `library-source/<key>.png`. The key is the dish's id and file name; it is fixed, never rename one. Every picture is a **square, 1:1**, with **one round vessel** (a steel plate, a white plate or bowl, a pizza tray, or for drinks a large steel tray) whose rim fills **94 to 96 percent of the width**, on a **flat charcoal-brown background** (#1C1714), lit from the top left. The processing script makes the picture round (see step 2): everything outside the vessel becomes transparent, so the plate lies on any colour.

### Processing: `node scripts/library-process.mjs`

```
node scripts/library-process.mjs [--source library-source] [--only key1,key2] [--out public/food-library]
```

It needs Python with `opencv-python` and `numpy` (`pip install opencv-python numpy`; set `PYTHON` to use another interpreter). `sharp` is already a dependency. For every `<key>.png` (or `.jpg`, `.webp`) in the source folder whose key is in the catalogue (a file with any other name is listed as unknown and skipped; with two files for one key the PNG is used):

1. **Measure** it (`plate_qa.py`, one Python process for the whole run) and **judge** it by the rules below.
2. If it **passes**, write `<out>/<key>.webp`: cropped to a centred square (only when the picture is within 3 percent of square), resized to **512 x 512**, WebP quality **80**, stepped down by 5 (never below 60) while the file is over 36 KB. The synthetic test pictures come out around 8 KB; real food pictures are expected near the 25 KB the prompt pack names, and a file is only larger than 36 KB when even quality 60 is not enough. **The picture is made round (changed 2026-12-09 for the new guest menu, whose tiles are deep colour):** everything outside the vessel's measured circle is transparent (`roundAlpha`), so a watermark some tools stamp in a corner, such as a sparkle, is gone, and the plate lies on any colour with no ring of the shooting background. The measured circle is the hull of the vessel and can be a little bigger than the plate and off to one side (the dosa measured about 1 percent), so in the circle's outer band (from 96 percent of its radius outwards) a pixel that is the background's colour is made transparent too, softly between 10 and 34 grey levels of difference (this relies on the flat dark background the QA enforces). The WebP keeps its alpha at quality 90; the dosa comes out at about 36 KB. Pictures made before this date are square with the background in the corners: run the script again on the source to make them round (a restaurant's own stored copy, `library/KEY.webp`, keeps the old picture until it is chosen again).
3. Write `<out>/manifest.json`: `{ version: 1, generatedAt, entries: [{ key, bytes }] }`, sorted by key, listing **every picture in the out folder**, so a run with `--only` does not forget the pictures of earlier runs. A picture that fails is not written; an older passed picture of the same dish stays until a new one passes.
4. Write `<source>/contact-sheet.png`: every picture of this run in one grid (200 px tiles, eight across, the key under each, a failed one in a red frame). **Look at it and approve it before anything ships.**
5. Print the report: how many passed, failed and are missing (catalogue keys with no picture), the unknown files, and for each failure its key and reason; then the warnings (see below).

**Exit code**: 0 when nothing failed (missing pictures are reported but are not failures), 1 when a picture failed, 2 when the script could not run (no Python or opencv, a bad option, no source folder, a key in `--only` that is not in the catalogue). Only the passed pictures are ever written; fix the failed ones (regenerate them) and run it again, or with `--only` for just those keys.

### The pass rules (`QA` in `scripts/library-process.mjs`)

| Rule | Passes when | Failure code |
|---|---|---|
| Size | width and height at least **1024 px** | `too-small` |
| Shape | the long side is at most **3 percent** longer than the short side (a picture within 3 percent is cropped to a square, beyond that it fails) | `not-square` |
| Vessel found | a round vessel is found against the flat background | `no-vessel` |
| Coverage | the vessel's diameter is **90 to 100 percent** of the width (the pack asks for 94 to 96; the upper limit has 0.5 percent of measuring tolerance, so a limit of 100.5 percent) | `coverage-low`, `coverage-high` |
| Centre | the vessel's centre is within **2 percent** of the width from the picture's centre | `off-centre` |
| Flat corners | the four corner patches (6 percent of the width each) differ by at most **12** grey levels (0 to 255) | `corners-not-flat` |
| Same background | the corner brightness is within **12** grey levels of the **median of the run** (checked when the run has 3 or more pictures) | `outlier-background` |
| Readable | the file can be read as a picture | `unreadable` |

Every failing rule is reported, not only the first. One **warning** (not a failure): a vessel whose roundness is below 0.93 (not a clean disc: something may stick out of the rim, or the vessel is oval); the coverage rule already rejects what sticks out far, so look at it on the contact sheet.

### How the helper measures (`scripts/lib/plate_qa.py`)

It prints one JSON line per picture and the Node script applies the rules, so every number that decides is in one place. The picture is shrunk to 640 px, then:

- **Background** = the median of the four corner patches. Each patch is measured with its **median**, not its mean, so a small corner watermark cannot make a good picture look uneven.
- **Foreground** = what is brighter than the background by a margin (40 percent of Otsu's threshold, kept between 14 and 32 grey levels). The difference is signed, so the soft shadow under the rim, which is darker than the background, is not counted.
- **The vessel** = the largest outer contour, closed with a small kernel (on a padded mask, so a vessel that nearly touches an edge is not stuck to it). Its **convex hull** is taken, because a dark patch on a steel rim leaves a notch in the contour but never in a round vessel. `cv2.minEnclosingCircle` of the hull gives the circle: coverage and centre. **This is the measure.** A handle or a katori leaning over the rim inflates it, which is what the coverage rule must see. On a clean disc it is exact to about 0.3 percent (the outline is found slightly wide).
- **Cross-check**: `cv2.HoughCircles` on the edges. A Hough circle within 3 percent of the hull circle (centre and size) confirms the fit and is reported as `houghCoverage`; it is `null` when Hough finds no such circle. It is not used to decide: on a plate with a raised inner lip Hough often locks onto the lip instead of the rim, so it can confirm a fit but cannot replace one.
- Also reported: `roundness` (hull area over circle area, 1.0 for a disc; a clean vessel is above 0.97), the mean brightness of the whole picture, and the background colour (used to repaint the corners).

What was **not** verified: the helper was tested on synthetic pictures (a steel-like disc on the flat colour, at several sizes, shifts, backgrounds, with a corner sparkle, as PNG and JPEG), not on the real library, which did not exist when it was written. Run it on the first real pictures and look at the contact sheet before trusting the numbers; if real steel rims make the coverage read low, the margin (40 percent of Otsu, 14 to 32 levels) is the number to tune.

## The catalogue (`src/lib/food-library/catalog.ts`)

`FOOD_LIBRARY` has one entry per row of the dish table, in the table's order:

```ts
{ key, name: { en, hi, gu }, diet: 'veg' | 'non_veg' | 'egg', group, aliases: string[] }
```

`group` is one of eleven ids (`FoodLibraryGroup`): `gujarati`, `north-veg`, `non-veg`, `breads-rice`, `thali`, `south`, `street`, `chinese-soups`, `fast-food`, `beverages`, `desserts`. `GROUP_ORDER` lists them in the order of the table's sections. `libraryImagePath(key)` is `/food-library/<key>.webp`.

**Aliases** are written by hand: the spelling and Hinglish variants of the same dish that an owner may type ("masaladosa", "masala dosai", "paneer butter", "golgappa" for pani puri, "wada pav"). A different dish never goes in: dal fry is not dal tadka, raj kachori is not kachori. The Hindi and Gujarati names are matched through `name`. `tests/unit/food-library.test.mjs` proves the catalogue equals the table (parsed from the markdown), every entry has text in all three languages, no alias or name equals a spelling of another dish, and every name and alias finds its own dish first.

## Name matching (`src/lib/food-library/match.ts`)

`matchLibrary(text, limit = 6)` returns `{ entry, score, reason }[]`, best first. An empty or one-letter text returns nothing, and so does anything that does not match well ("xyzzy", "pepsi", "dal fry").

`normalizeName(text)` makes the comparison forgiving: lower case; Latin accents removed; punctuation and extra spaces collapsed; Indian digits turned into Western ones; for Latin text, `ph` becomes `f`, a doubled letter becomes one ("jaamun" is "jamun", "tikka" is "tika") and a final `y` becomes `i` ("idly" is "idli"); for Hindi and Gujarati, the spelling slips that owners mix up are folded (the nukta dot, chandrabindu and anusvara, long and short i and u, the two la letters) but the letters themselves are kept. Both sides of every comparison go through it, and spaces are ignored when comparing ("masaladosa").

The tiers, best first (`reason` in brackets):

1. **Exact** (`name`, `alias`): the whole text is a dish name in any of the three languages (100) or an alias (95).
2. **Prefix** (`prefix`): the text is the beginning of a name, for typing as you go. One that ends on a whole word (90: "paneer" in Paneer Tikka) beats one that stops inside a word (52: "bhaji" in Bhajiya). An alias counts only when the text is at least 80 percent of it, so "masala" does not find Chaas through "masala chaas".
3. **Words** (`words`): every word of the text is a whole word of a name, in any order, the last one may be only the start of a word (3 letters or more); or a name of two words or more lies wholly inside a longer text ("special masala dosa" finds Masala Dosa; "paneer tikka masala" finds Paneer Tikka). "dal" lists the three dals; "dosa" lists the dosas, Masala Dosa first.
4. **Typo** (`typo`): only when nothing above matched. One wrong, missing, extra or swapped letter in a word or a whole name, when the longer one has 5 letters or more and the shorter at least 4 ("ghulab jamun", "chiken biryani", "tandori roti", "biriyani").

A tie is broken by how common the dish is (a short list at the top of the file: Masala Dosa, Paneer Butter Masala, Dal Tadka, Chicken Biryani, ...), then by the catalogue order. The dish table has three pizzas (margherita, farmhouse, paneer), so "pizza" lists three.

## What the editor does with it (built in phase A, 2026-12-09)

1. The photo section of the dish editor (`FoodLibraryPicker.tsx`) asks `suggest(name)` (`src/lib/food-library/available.ts`, over `matchLibrary`) while the owner types the dish's name in any of the three languages. Only pictures that EXIST count: `available.ts` reads `/food-library/manifest.json` once, so a dish of the catalogue whose picture has not been made yet is never offered. A match is offered as "Use the Masala dosa picture?" with the plate previewed; **Browse pictures** (`FoodLibraryDialog.tsx`) lists the existing pictures by `GROUP_ORDER` with a search. A dish that has its own photo gets no suggestions (Browse is still there). The owner's own upload (the dropzone, headed "Your own photo") replaces a library choice at any time.
2. Choosing one sets the dish's image to the in-app path `libraryAppPath(key)` (`/food-library/KEY.webp`). On save, `hostImage` in `src/lib/services/supabase/admin.ts` turns it into **the restaurant's own copy**: the file is fetched from the app and uploaded to the public `media` bucket at `<restaurantId>/library/KEY.webp` (`hostedLibraryPath`), one file per picture per restaurant, and the public https address is stored as the dish's `image_url` (the database check `menu_items_image_url` wants https). The storage policy has insert, update and delete for owners and managers but **no select**, so an upsert would be refused: a plain upload is used and "already exists" counts as success. The demo restaurant keeps the in-app path (there is no storage). Nothing refers back to the library after the copy.
3. The folder name `library` is what tells the guest menu a picture is an illustration: `isLibraryImage(url)` (`src/lib/food-library/library-image.ts`, accepts the stored copy and the demo's in-app path) drives the note **"Pictures are for illustration. A dish may look a little different."** under the plate in the dish sheet and once at the foot of the menu (`docs/menu/guest-v2-spec.md`). A restaurant's own upload never goes in `library/`.

The first picture, Masala Dosa (the owner's style lock, 2026-12-09), measured: the plate covers 95.1 percent of the width, its centre is 0.56 percent off, the four corners are flat (spread 0), roundness 0.969. Not yet checked live: a real upload to the real bucket, and a second dish with the same picture.

## Adding a dish

1. Add a row to the table in `docs/menu/image-library-dishes.md` (a new key that is a-z, 0-9 and underscores and never reused, the three names, the diet, the line for the picture) under the right section.
2. Add the matching entry to `FOOD_LIBRARY` in `src/lib/food-library/catalog.ts`, in the same position, with the same key, names, diet and group, and a handful of aliases (variants of the SAME dish only).
3. Make the picture (prompt pack: the style block, the dish line, the approved Masala Dosa picture as the style reference), save it as `library-source/<key>.png`, and run `node scripts/library-process.mjs --only <key>`.
4. Look at the contact sheet, commit `public/food-library/<key>.webp` and `manifest.json`, and run `node --experimental-strip-types --no-warnings --test tests/unit/food-library.test.mjs tests/unit/library-process.test.mjs` (the first one fails if the table and the catalogue disagree, or if the new aliases collide with another dish).

The catalogue's keys and group ids are quoted lowercase words inside `src/`, which the icon scanner (`npm run icons:check`) reads as possible icon names; it only complains about a word that is both a Material Symbols name and missing from the font subset.
