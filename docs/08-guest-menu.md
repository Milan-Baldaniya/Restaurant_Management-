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

## The header (redesigned 2026-12-25, `src/components/guest/v2/TopBar.tsx`)

Two rows on a phone, one from 600px. **Toolbar:** the table the guest sits at (or "Parcel"; ordering menus only), then **"Rate us"** (a labelled pill: a bare star was not understood; once the guest has rated it reads "Rated 4/5" and still opens the sheet to change it), the cart with its badge, the three dots. **Sign:** the restaurant's logo, large, on a plate of the menu's raised ground (so a logo made for a light page, or a transparent one, reads in the dark theme). The restaurant's name is no longer written beside it: it is the page's one `h1`, read aloud (not drawn) when a logo carries it, and drawn on a deep plate in the brand serif when there is no logo or the logo does not load.
- Logos are of every shape (wordmark 5:1, badge 1.2:1, tall), so the plate has a fixed height (80px; 96px from 600px) and **hugs the logo's own width**: fitted, never cropped, never stretched. It is **centred** at every width, on the same axis as the offer band, the section title and the review card under it; the toolbar above it is the only row that is edge to edge.
- **One rhythm down the page** (so nothing looks 'off' from top to bottom): toolbar, 8px, sign, 16px, search bar, 12px, band. The page padding is 24px (32px from 600px) and the search bar, the diet tabs and the tiles all start on it. In a row of tiles the description and the arrow sit on the card's foot (`mt-auto` in `DishCard.tsx`; a card is as tall as the tallest of its row), so they line up whether a name takes one line or two, and a row of short names is not made taller for nothing. When any dish of a grid has a tag line ("New", "Chef's pick"), every card keeps that line's place (`reserveTag`, from `DishSection.tsx`), so the names of neighbours start on one line. The deep band is a stripe across the page column, with its content inset by the page padding; that is by design.
- The logo is drawn up to ~290px wide, so its small copy is 640px wide (`LOGO_THUMB_WIDTH` in `src/lib/media/thumb.ts`) and the `brand/` folder, where the company puts a customer's logo at onboarding, gets thumbnails too (`scripts/backfill-thumbs.mjs` made them; before, even the 48px mark loaded the 160KB original).
- **Empty margins in a logo file make it small** (Gita's file is 450x800 with the badge in 78% x 35% of it). `scripts/trim-logos.mjs` (dry run by default; `--apply` backs the originals up to `onboarding/backups/logos/`) trims the transparent margin, keeps a 4% one, rebuilds the 640px copy and bumps `?v=`. Run it for every new customer's logo. An owner's own upload in Settings is not trimmed (a follow-up).
- Tests: `tests/e2e/guest-menu-v2.spec.ts` ("the top bar" block; the spacing rhythm, the shared left edge and the tile-row alignment are in "the page"). The server-drawn page keeps the table chip's place empty until the table is known (`tests/e2e/guest-ssr.spec.ts`).
