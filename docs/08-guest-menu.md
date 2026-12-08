# The guest menu: categories, dishes and photos

What a guest sees after scanning a table's QR code: the Free plan's menu-only page (`MenuOnlyPage`) and the ordering menu of the Pro plan (`MenuPage`). Both are built from the same pieces.

## Design (decided 2026-12-05, after research and the unslop process)

**Direction.** Product: a phone menu a guest scans and reads, in three languages. Character: warm, orderly, legible. World: a printed menu card and a plated table. Moments: the dish photos (the only rich colour in the list) and the restaurant's brand band at the top. Signature: each category is its own card, the name on the left and its dish count on the right.

**Categories: one rounded card each** (`MenuSection`). The page stays quiet (`surface`); every category is a card (`surface-container-low`, a 1px `outline-variant` hairline, radius 28) with a header (name, and "5 dishes") and its dishes as flat rows between hairlines. Rows are not cards, so there is no card inside a card and the radii add up (28 − 16 padding = the photo's 12). Colour is deliberately *not* used to tell categories apart.

Why not coloured or alternating bands, which were the first idea: research (NN/g on common regions, Material 3 colour guidance, WCAG 1.4.1) found them the riskiest option. Adjacent tonal bands differ by only 1.05–1.23:1 in the light theme and look much stronger in the dark one, so they do not read alike in both; a hue per category fights the green and brown vegetarian / non-vegetarian marks of FSSAI and the restaurant's own colour; and they look "generated". A quiet card per category gives the same clear partition without those risks.

**Dishes: text first, a square photo at the right** (`MenuDishRow`). Research (NN/g "mobile list thumbnails": put the thumbnail on the right when the image is secondary or cannot be guaranteed for every item; Zomato and Swiggy do the same) agrees with what this product needs, since an owner will not have a photo for every dish.
- Photo: a fixed 104px square (120 from a tablet up), 12px radius, `object-cover`, so the row does not move when the photo arrives. A sold-out dish keeps its photo in grey.
- No photo: **no photo slot at all** and the text uses the full width. No grey tile, no initial, no logo watermark: a placeholder spends 104px on nothing, and an initial breaks in Devanagari and Gujarati.
- The photo is a button: it opens the dish large (4:3, with the name, the vegetarian mark, the price and the description) in a dialog; Close and Escape return focus to the photo.
- On the ordering menu the same row carries the Add button or the quantity stepper at the end of the price line (`action`). The Popular strip keeps photo-led cards.

**Not done, on purpose.** A sticky bar of category chips with scroll-spy already existed and was kept as it is. Research suggested showing counts in the section header rather than on the chips (done), and an "all categories" sheet beyond about 10 categories (not needed yet).

## Options, tags and offers on the menu (added 2026-12-08)

A dish row shows its **tags** (Best seller, Chef's special, ...) next to the existing Popular marker, and a dish with options opens the **option sheet** instead of adding straight to the cart; offers appear as **chips** above the menu. How these work, the data behind them and the pricing rules: `docs/11-menu-options-offers.md`. The menu design itself has not changed yet; the redesign (phase A of `docs/menu/PROGRESS.md`) starts after the owner approves its Direction.

## Demo data

`scripts/seed-demo-menu.mjs <owner email>` fills a restaurant with a demo menu: 7 categories, 25 dishes, 17 of them with a photo (8 without, as in real life), one sold out, six marked popular. It is safe to run again (an existing dish or category is left alone; the owner's own categories move to the end of the menu). It hosts each photo in the `media` bucket exactly as the dish editor does (cropped to 4:3, WebP, about 60 KB), then fills Hindi and Gujarati with the real translation engine for that restaurant only.

```
node --experimental-strip-types --no-warnings scripts/seed-demo-menu.mjs raju@gmail.com
```

Photo credits (Pexels License and Unsplash License: free for commercial use, no permission or credit needed; named here out of courtesy): Nourishment DECODED (dabeli), Umesh Soni (pav bhaji, Unsplash), I Own My Food Art (samosa), Milton Das (dhokla, naan), Anil Sharma (paneer tikka, dal), Jack Baghel (dosa), Zoshua Colah (chole bhature, Unsplash), Anand Raj (thali), Ahmad No More (biryani), kailash kumar (gulab jamun), Jahra Tasfia Reza (jalebi), Abhinav Singh (chai), SimplyArt4794 (lassi), prasannabaarathi (lime soda), Denys Gromov (coffee). The thali is a generic North Indian one, and the naan is garlic naan, not visibly buttered.

## Tests

`tests/e2e/guest-menu-design.spec.ts` (stubbed menu, so no restaurant's data is needed): a card per category with its name and count, rows inside it, the photo as a square at the right, no slot without a photo, tap to open large and focus returning, sold out in grey, no overflow and no serious accessibility violation at 360px in both themes, and the ordering version of the same rows.
