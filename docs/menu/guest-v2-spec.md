# The guest menu V2: reference-faithful default rollout

Rewritten 2026-12-09 after the owner looked at the first `?menu=v2` and said it was "the worst design" next to his reference and asked for **the same design** ("same to same"). The first version kept a Material-3 look and an all-sections scroll; this one follows the reference screen by screen. On 2026-12-12 V2 became the default for every guest restaurant; `?menu=v1` is the explicit rollback. Read `AGENTS.md`, `.agents/rules/design-unslop.md` (with the owner's exception for the pattern, section 2), `DIRECTION-A.md` and `CONTRACT-F.md` first.

## 1. The reference

The owner's Pinterest pin (`pin.it/1cvpA0AIz` and `pin.it/35c04LthU`, the same pin 983121793673245354, "Digital Menu UI", a concept for a Japanese ramen restaurant called "Asia"). The picture is `og:image` of the pin (kept outside the repository: it is someone else's design); the owner also pasted three crops of it. Measured from the picture, scaled to a 375 px wide phone (the phone in the picture is 625 px wide, so every figure is the picture's divided by 1.667):

**List screen**
- Ground: a warm cream with a paper feel, about #EEE7D7 (hue 42, low chroma). Deep colour: a navy, about #2F4B82, used on three things only: the category band, the tiles and the lower panel of the detail.
- **Top bar**, about 58 px (below the status bar): the restaurant's name as a word at the left (hand-lettered in the picture, ours is our own face), the restaurant's round logo mark in the middle (about 48 px), a cart icon with a red round count badge at the right.
- **Category band**, 53 px high, full width, corners about 4 px, deep: five tabs equally spaced, each a thin line icon (about 24 px) over a 12 px label. The chosen tab is white and bold; the others are the same colour lighter. No circle, no pill.
- **Section title**: the chosen category's name, centred, about 28 px, in the cream's ink colour, 22 px under the band. Under it **four text sub-tabs** spread across the width (Seafood, Veggie, Meat, Poultry), 16 px; the chosen one is bold with a thin red underline a little wider than the word.
- **Grid**: two columns, page padding 28 px, column gap 19 px. **Tile**: 148 x 173 px (aspect 0.855), deep, with a faint pattern, corner radius about 8 px. Inside, top row 28 px: a small status word at the left ("Available", white, 13 px) and the price at the right (white, 15 px, bold); under it a **big round plate** of 132 px (89 percent of the tile) with a soft shadow falling right and down; the plate sits 8 px from the sides and about 14 px from the tile's bottom.
- **Under the tile**, on the cream, 10 px below it: the dish name, large (about 22 px, deep colour), then two lines of description (13 px, deep colour at 80 percent) cut with "..." and, at the right end of the second line, a small red arrow pointing right. Row gap about 24 px.
- The first row of tiles starts about 215 px below the top of the app: the first screen holds the top bar, the band, the title and the sub-tabs, and two rows of tiles.

**Detail screen** (it replaces the list under the same top bar and band)
- A small red back arrow at the left under the band, 30 px.
- A **big round plate**, 264 px (70 percent of the width), centred, soft shadow. The name under it, large (about 26 px, deep colour), a heart at the right (not for us).
- A **deep panel** across the lower part (about 290 px, with the device's rounded bottom corners): a meta row (size and calories at the left, a heart count at the right) over a hairline, the description (15 px, cream ink, three lines), a smaller line of ingredients (12 px), the **price large** (30 px) at the right, and at the bottom a **quantity pill** (outlined, minus, 1, plus, 142 x 40 px) at the left and a **filled "order" pill** (cream fill, deep text, 143 x 40 px) at the right.

## 2. What we take, what we change, and the owner's decisions

Taken as it is: the cream ground, the deep band with line icons, one category at a time with a centred title and sub-tabs, the patterned deep tiles with the status word and the price on top and the big round plate, name and two lines and an arrow under the tile, the big plate and the deep lower panel with the price, the quantity pill and the order pill.

Not taken (nothing is invented for a Restonu dish): hearts and like counts, calories, a hand-lettered font. **Typography is ours**: the Roboto Flex stack and the M3 scale; the restaurant's name in our brand serif face as the guest header uses today; Hindi and Gujarati wrap to two lines.

The owner's decisions (this session): (1) **colour is the restaurant's own brand colour, deepened, on a cream ground** (a restaurant with a blue seed gets a deep blue; the default Restonu orange gets a deep brick-brown); (2) **a very subtle tone-on-tone pattern** on the deep parts is allowed, an explicit exception to the unslop rule against decoration: a restrained geometric line pattern (Indian jaali type), derived from the deep colour (never a hex literal), only on tiles, band and panel; (3) **the dish card has only the arrow** (no "+", no pill on the card); a tap anywhere on the card opens the dish; **there is no new page: the dish opens in a drawer** (from the bottom to the top on a phone).

## 3. How it maps onto the product

**Colour, all from the restaurant's seed, set as CSS variables on the menu's root, no hex:**
`--menu-ground` (cream: HCT tone about 93 to 94, chroma about 8, hue pulled toward yellow so an orange seed gives cream and not pink), `--menu-deep` (the band, the panel: tone 22 to 25 of the brand hue, chroma kept, tone clamped so cream text on it keeps 4.5 : 1 for any seed), `--menu-deep-2` (the tiles: a step lighter), `--menu-on-deep` (cream), `--menu-on-deep-2` (cream at 80 percent), `--menu-accent` (the red-like accent: the arrow, the underline, the badge: the error role family for the badge, the brand `primary` for the arrow and the underline so contrast on cream holds) and `--menu-pattern` (an SVG built in JS from the deep colour plus 6 percent lightness). In dark mode the ground is the ordinary dark surface and the deep parts a lighter deep so the tiles still read. The function is `generateExtraTones` in `src/design-system/theme/hct.ts`; `src/components/guest/v2/menu-theme.ts` turns it into the variables.

**Icons:** thin line icons come from a second, small static font file (weight 300, only the glyphs used with it) through `EntIcon`'s `light` prop; the category icons are the same names the owner picks in the editor.

**Pictures:** a library picture is a round WebP with a transparent outside (the processing script masks the circle); the plate has a soft shadow from the shadow token. A restaurant's own photo (4:3) is cropped to a circle by CSS. A dish without a picture is a deep circle with its category's icon (the same plate). Generated transparent cutouts do not receive an additional white border or image glow; the card controls the plate presentation.

**Information structure:**
- The band lists the menu's categories (plus **Popular** first, a star icon, when popular dishes exist). The page shows **one category**: its name centred, the sub-tabs, the grid. The sub-tabs are the real filters: **All, Veg, Non-veg, Egg**, only the kinds the category's menu has (hidden when there are fewer than two).
- **Search** is an icon in the top bar; it opens a field under the bar; with text typed, the page lists the matches from every category (a flat grid under the title "Results"), ignoring the band.
- **Offers** stay as one thin strip under the top bar (the first thing the owner asked for), a tap opens the list.
- **Top bar right side**: search, cart with a red badge (ordering menus; the count, links to the cart) and a "more" menu holding **language, theme, Call waiter and My orders**. The sticky bottom cart bar stays on phones (it has the total) and the docked order panel stays from 1200 px.
- **Tile top row**: status word ("Available" or "Sold out") with the veg / non-veg mark next to it at the left, the price at the right ("from" when a required size sets it). A sold-out tile is grey with the plate grey. The dish's first tag (Best seller...) is a quiet line above the name.

**The drawer** (one component, no route):
- Under 600 px: a drawer that rises from the bottom to the full height (the M3 motion helper; instant with reduced motion), a back arrow top-left, the big plate, the name, the tags, then the deep panel. From 600 px: a centred dialog; from 900 px two columns (plate, name, tags at the left; the deep panel at the right), below that one column.
- The browser's Back closes it (a history entry `?dish=<id>`); Escape closes it; focus returns to the card.
- The **deep panel** holds the meta row (spice, prep time), the description, the option groups drawn for a deep ground by `DeepScope` (a wrapper that swaps the colour roles for everything inside, so the existing radios, checkboxes, chips, the combo "Included" block and the sold-out parts stay readable and pass axe), and a sticky action row: the **price large**, the **quantity pill** and the filled **Order** pill (it keeps saying why it is disabled, and shows the total). On a Free menu the drawer is read-only: no pill, no Order.
- Closing by mistake keeps the choices; Order clears them (the rule fixed on 2026-12-08).

## 4. Proportions to build to (375 px phone; larger windows scale the grid columns, not the tile)

Top bar 58; offer strip 40 (only when there are offers); band 53; title block 22 above, 28 type, 14 under, tabs 16 type, 44 high touch rows; tile 148 x 173 (aspect 0.855, kept in every column count); plate 89 percent of the tile; tile top row 28; gap 19; page padding 24 (the reference's 28 minus our 4 dp grid); name 18 to 22 (our `title-large` for the name is 22: use `title-medium` 16 weight 500 only where a name would otherwise break the grid in hi or gu); description `body-small`, two lines; arrow 20; drawer plate 264 (70 percent), name `headline-small`, panel padding 20, pills 44 high (the reference's 40 raised to our touch minimum), price `headline-medium`.

## 5. Behaviour, flag and what stays

- V2 is the default. Generated restaurant and table/parcel QR links carry `?menu=v2`, so a remembered V1 rollback cannot change the menu opened by a new QR scan; the entry page remembers that choice through the versioned `localStorage` key `rm:menu-version-v2`. `?menu=v1` is the documented rollback; `?menu=v2` restores V2. The old `rm:menu-version` key is intentionally ignored so a legacy preference cannot block the rollout. v1 files are not touched.
- Same data and logic: `useMenuBrowse` (a `mode: 'single'` that skips the scroll-spy; v1 and the old Free page keep the old behaviour), the cart store, `cart-lines`, `price-basket`, offers, `isOrderable`, `comboSummary`, the option logic.
- **Test ids kept:** `menu-v2`, `dish-<id>` (the card), `dish-photo-<id>` (the button that is the whole card), `dish-tile-<id>`, `dish-price`, `category-<id>` (the band tabs, `aria-current`), `diet-filters`, `diet-<kind>`, `offers`, `photo-close` (the drawer's back arrow), `option-sheet` and every `option-*`, `sheet-*`, `library-note`, `sticky-cart`, `order-panel`, `more-menu`, `call-waiter`, `my-orders-link`, `table-badge`. **Gone:** `add`, `increase`, `decrease`, `quantity` on cards, `popular-*`, `category-section-*`, `category-count-*`. **New:** `category-band`, `section-title`, `search-toggle`, `cart-button`, `cart-badge`, `card-arrow`, `drawer` (the Order pill keeps its id `option-add`; the rest of the sheet's ids are kept).

### Raju asset migration (2026-12-12)

Raju (`raju@gmail.com`) now has the curated seven-category, 25-dish Indian menu documented in [`raju-black-plates.md`](./raju-black-plates.md). The live replacement is intentionally separate from the UI rollout: `scripts/replace-raju-menu.mjs` writes a JSON snapshot under `supabase/backups/`, uploads one optimized WebP per dish to the existing `media` bucket, replaces only Raju's categories/items, removes only old Raju-owned storage objects, and runs the existing translation worker when configured. No schema or other restaurant data is changed. The generated-image disclosure remains in the guest menu for these illustrative assets.

### Patel Dosa asset cleanup (2026-12-15)

Patel Dosa's existing 16 distinct dish assets were cut out from their cream source backgrounds and normalized to transparent 960×960 WebPs with the same 860 px visual footprint. The processing and publish scripts are [`prepare-transparent-patel-dosa-assets.mjs`](../../scripts/prepare-transparent-patel-dosa-assets.mjs) and [`publish-transparent-patel-dosa-assets.mjs`](../../scripts/publish-transparent-patel-dosa-assets.mjs). The first r2 mask was corrected after visual QA found that a largest-component pass removed food that was separated from the black plate; the current flood-fill mask keeps the whole dish and removes the pale backdrop and warm shadow. r3 overwrites the existing Patel paths, cache-busts the affected menu rows, and removes only unreferenced objects inside Patel's menu folder. Repeated dishes reuse those 16 objects; no per-row duplicate image is generated. Shared Ghughra/Pav visuals remain in `shared/menu` and are not copied into Patel's folder.

### Mr. JK Chole Kulcha onboarding (2026-12-15)

The free Surat food-court stall `mr-jk-chole-kulcha` is live with the same V2 layout and three enabled locales (`en`, `hi`, `gu`, default `gu`). Its 14-row catalog follows the supplied Gujarati print menu. The generated logo is a transparent WebP derived from the attached Mr. JK sign. Eleven distinct black-ceramic transparent dish cutouts were uploaded once; repeated Butter/Jain Butter uses one object, while Cold Drink and Chhas reuse the existing shared Ghughra objects. The full asset manifest and locked prompt are in [`mr-jk-chole-kulcha.md`](./mr-jk-chole-kulcha.md).

### Shri Radhe Locho & Live Khaman onboarding (2026-12-15)

The free Surat food-court stall `shri-radhe-locho-live-khaman` is live with the same V2 layout and three enabled locales (`en`, `hi`, `gu`, default `gu`). Its 28-row catalog follows the supplied Gujarati menu boards, including four size choices on each locho and khaman row. Nineteen distinct natural-food black-ceramic transparent cutouts were generated and uploaded once; repeated rows reuse their visual, while Cold Drink and Chhas reuse existing shared assets. The transparent SRL logo and full food analysis, prompt lock and asset manifest are in [`shri-radhe-locho-live-khaman.md`](./shri-radhe-locho-live-khaman.md).

### Dev Cheese Aloopuri onboarding (2026-12-15)

The free Surat food-court stall `dev-cheese-aloopuri` is live with the same V2 layout and three enabled locales (`en`, `hi`, `gu`, default `gu`). Its 34-row catalog follows the supplied Gujarati boards: Aloopuri and Bombay Bhel keep Small/Large choices, Momos keep Half/Full choices, and Water Bottle keeps Small/Large pricing. Thirty-two distinct transparent food/drink assets were generated once; repeated choice rows reuse their visual, while Cold Drink and Chhas reuse existing shared objects. The generated Gujarati logo, natural-food analysis, prompt lock and asset manifest are in [`dev-cheese-aloopuri.md`](./dev-cheese-aloopuri.md).

## 6. Checks

The gate is a **side-by-side look** against the reference at 375, 768 and 1280 px, light and dark, English and Hindi, with and without pictures, before any spec is run. Then the targeted specs on laptop, mobile and tablet, axe 0 serious or critical in light and dark in en, hi, gu, 44 px targets, text +40 percent at 360 px without overflow, the library and combo live specs.

## 7. Measured on 2026-12-09 (local production build, the real `raju` menu with photos; Lighthouse mobile, simulated 4x CPU and Slow 4G)

- **First-load JavaScript of `/r/[slug]/menu`** (gzip): 495.4 KB before the v2 work (the commit before the lanes), 516.2 KB now (+20.8 KB, 4 percent: the page, the sheet, the keyword table, the library helpers). Both menus ship in the same route until the default switches, then v1 can go.
- **CLS** 0.011 (v1) and 0.000 (v2), under the 0.02 budget.
- **TBT** about 520 ms (v2) against 540 to 1,780 ms (v1, which varied between two runs); over the 200 ms stand-in for INP in both: the cost is the roughly 500 KB of script (MUI and the design system) on a 4x slower CPU, not the new screens.
- **LCP: v2 7.8 s, over the 2.5 s budget.** v1 reads 3.2 s, but that is not comparable: v1's LCP element is an early placeholder (unthrottled 0.15 to 0.4 s), while v2's is the first real plate photo (unthrottled 1.6 to 1.9 s). The breakdown of v2's: first byte 0.46 s, **load delay 5.9 s**, load 1.0 s, render 0.4 s. The picture is not in the page's HTML: the menu is fetched by the browser after the script has run, so the first plate is requested only then. The same wait applies to v1's real dish rows. The fix is to render the menu on the server for live restaurants (the dishes and the first plates in the first HTML, the client then keeps them fresh); it is a change to how the guest route gets its data, not to the new screens, and it is **not done**.

## 8. As built (2026-12-09, phase F) and where it differs from the reference

Looked at in the browser at 375, 768 and 1280 px, light and dark, English and Hindi, with photos (the real `raju` menu) and without (the demo restaurant); side by side with `pin-orig.jpg`. Same structure, screen by screen. What differs, on purpose or because the product needs it:

- **Colour and pattern:** the default Restonu saffron-orange seed stays saffron orange in the deep band, tiles, drawer panel and accent; a restaurant with a colour of its own gets that admin-selected seed, deepened with the same contrast-safe HCT rules (a blue seed gives a blue deep colour, a green one a deep green), on the cream. Admin brand settings are the source of truth for guest-menu colours; a jaali lattice replaces the reference's wave pattern (owner's choice).
- **Top bar:** the name is `title-medium` in the brand serif (up to three lines), not hand-lettered; the table line ("Table 5" / "Parcel") sits under it; the bar is therefore 56 to 76 px, not 56. The cart badge shows only when something is in the order; the cart button exists only for a restaurant that takes orders (a Free menu has no cart, waiter or orders).
- **Offer strip** (the reference has none): 44 px, between the bar and the band; the first thing the owner asked for.
- **Band:** a label that wraps to two lines ("Main course" at 375 px) makes the band 72 px; icons stay on one line (labels go under them). Labels are cut with an ellipsis after two lines.
- **Tile:** the veg / non-veg mark (required in India) sits beside the status word, on a small cream chip; the status word is hidden on a narrow tile next to a "from" price or a four-digit price (it stays in the DOM for screen readers). Names are not kept two lines tall; a descriptions row may start at different heights.
- **Popular page:** the page opens on Popular when the menu has popular dishes; cards there leave out the "Popular" line (every dish is).
- **Drawer:** the top corners are rounded (28 px) like the reference's device; the plate is 70 percent of the screen width (52 percent, at most 200 px, for a dish that has choices to show, so the options are not pushed below the action row); the tags are monochrome chips (ink on the raised ground) so no tag brings a colour of its own onto the cream; the action row (price, quantity pill, Order pill) is sticky at the foot of the deep panel. Hearts, calories and like counts are not built (nothing to put there).
- **More menu, offers sheet, order panel, cart bar:** these keep the standard M3 surfaces (the first two are portals): they are the brand's tint, not the cream.
- **Not built:** a deep link to a dish (a reload with `?dish=` shows the menu and clears it).

**Item card, measured again (third round).** From an enlarged crop of the reference (the picture is 2.915 px per CSS px of a 375 px phone): the bowl is as wide as the tile and its middle sits on the tile's bottom edge; the tile is 100 px of a 175 px block in a 148 px column (57 percent), the bowl starts 27 px under the tile's top, and its lower half hangs out onto the cream with a soft shadow. This replaces the "plate 89 percent of the tile, 8 px from the sides and 12 px from the bottom" of section 1. Text: status word 11 px, price 14 px bold, name about 20 px, description 12 px in two lines, arrow 16 px; the name starts 8 px under the bottom of the plate.
