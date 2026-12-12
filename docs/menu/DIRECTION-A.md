# Phase A: the new guest menu. Audit and Direction (for the owner's answer; nothing built yet)

This is the `unslop` gate (`.agents/rules/design-unslop.md`): audit the screen as it is, write the five-line Direction, show both to the owner, wait. No UI work for phase A starts before the owner answers (`PROGRESS.md`, decision M-16 when answered).

Looked at on 2026-12-08, in Chrome at 375 x 812 (2x): the demo restaurant (`/r/demo`, orange brand seed, no photos) on the current build, and the real `raju` menu on www.restonu.in (17 photos, the owner's own brand orange). The reference is the owner's Pinterest "Asia" pin (cream ground, category icon tabs, 2-column round-plate cards, dish sheet), with the offer banner and the corner price tag taken from the two Dribbble shots (`docs/menu/PROGRESS.md`, plan section 6). Ratings, delivery times and customer counts from those shots are NOT taken: Restonu has none and invents none.

## 1. Audit: what is on the screen now

| # | Sign | Where it lives | Evidence |
|---|---|---|---|
| 1 | Controls before food. The first dish starts at about 595 px of 812 (demo) and the first photo at about 650 px (raju): header, language control, table chip, call-waiter chip, offer cards, search, diet chips, category chips come first | `MenuPage.tsx`, `MenuOnlyPage.tsx`, `useMenuBrowse.ts` | screenshots `audit-1`, `audit-5` |
| 2 | The language switch is the biggest control on the first screen (a full-width three-part segmented control in the demo, a large pill in the header on raju) for something a guest touches once | `LanguageSwitcher.tsx` | `audit-1`, `audit-5` |
| 3 | The accent is on everything: selected language, "Table 5", "Call waiter", selected category, every Popular badge, every Add button are all the same peach container, so nothing is the one accent | `MenuPage.tsx`, `MenuDishRow.tsx`, `EntChip` use | `audit-1`, `audit-2` |
| 4 | Offers are two olive blocks of unequal width with a tag icon and an outlined mono "Code" pill: the loudest thing on the page, in a hue that is not the brand | `OfferChips.tsx` | `audit-1` |
| 5 | A dish costs about 216 px of height (five stacked lines and a full-width Add pill), so a phone shows 3 to 4 dishes per screen; a 97-dish menu is a very long scroll | `MenuDishRow.tsx`, `MenuSection.tsx` | `audit-2`, `audit-6` |
| 6 | Dishes with no photo are a bare text row next to dishes with a small square photo: a menu with some photos looks uneven, one with none looks unfinished | `MenuDishRow.tsx` | `audit-2` against `audit-6` |
| 7 | The dish sheet is a form, not the dish: full screen on a phone for two choices (about 515 px of empty space), no photo, no price until a size is chosen, a disabled button that just says "Add" under a line saying "Still to choose: Size" | `DishOptionsSheet.tsx` | `audit-3` |
| 8 | The "Popular" strip is a sideways carousel whose second card is cut by the edge, then the same dishes appear again below with a "Popular" badge | `MenuPage.tsx` | `audit-1` |
| 9 | Template look: tonal peach cards with large corners, one layout for every restaurant; it has no object from the world of food and no moment | whole page | all |

Not found (checked against `signs.md`): gradients, glows, glass, emoji, gradient text, uppercase tracked labels, exclamation marks, hype copy, fake ratings. Icons are one set and one size; numbers are one format (tabular). The copy is plain. So this is **polish plus one real redesign**, not a rescue: the surface passes (color, type, copy) stay close to what is there; the layout, the dish card, the dish sheet and the offer strip change.

## 2. Direction (five lines)

- **Product.** A guest at an Indian restaurant table scans a QR, finds a dish and orders it, in English, Hindi or Gujarati, on a mid-range phone, often one-handed.
- **Character.** Appetising, plain-spoken, quick.
- **World.** The plate seen from above on a table: a thali on a cloth, steel and brass bowls, the printed menu card the restaurant used before the QR.
- **Moments.** The round, top-down dish photo is where all the colour and richness lives: small and many in a two-column grid, large in the dish sheet. Everything around it (bars, chips, offers, buttons) is quiet and tinted only by the restaurant's own brand colour (M3 roles, no hex).
- **Signature.** The plate: every dish is a circle, the price sits on it as a small outlined tag at the photo's edge, and a dish with no photo is the same circle in the category's tone with the category's icon, so a menu without pictures still looks finished.

## 3. What this means for the screens

- **First screen** (phone): a slim top bar (restaurant name or logo, table, language as a small menu button, call waiter as an icon), one quiet offer line, one search row with a filter button (Veg / Non-veg / Egg move into it), a row of category icon tabs (round icon, short label), and the first row of dishes visible without scrolling.
- **Dish card:** two columns on a phone, three or four on a tablet or laptop. Round photo, name (two lines, Hindi and Gujarati wrap), tags (Best seller, Chef's special, ...) as one small line, price tag, and a round "+" that adds at once when the dish has no required choice and opens the sheet when it has.
- **Dish sheet:** one sheet for every dish (the option sheet merged into it): large round photo, name, tags, description, the option groups inline (required first, running price), quantity stepper and one "Add" button that shows the price. On a phone it takes the height it needs, not the whole screen.
- **Offers:** one calm strip under the top bar ("Buy 1 get 1 free on Hara bhara kebab"), tap for the detail and the code if there is one; nothing coloured except by the brand roles.
- **Colour:** the surface ladder and the one accent come from the restaurant's brand colour through the existing HCT seed (default Restonu orange `#F7761A`). A warm seed gives the cream ground of the reference; a green or blue seed gives that restaurant its own ground. Light and dark both work.
- **The Free menu-only page** gets the same cards and sheet (no "+" and no stepper; the sheet is read-only), as the decision M-11 says.
- **Kept as they are** (tests and features depend on them): the test ids `dish-<id>`, `dish-photo-<id>`, `category-<id>`, `category-section-<id>`, `add`, `photo-close`, `offers`, `option-*`, the cart, search, languages, call waiter, table token handling, all ordering rules.
- **Behind a flag first:** the new design was built and reviewed behind `?menu=v2`; after the rollout on 2026-12-12 it is the default, with `?menu=v1` retained as the rollback.

## 4. Three decisions I made for the owner, which he can change

1. **Category icons.** Each category gets an icon automatically from its name (Breads, Starters, Desserts, Drinks, Thali, South Indian, ...) through a small table, and the owner can change it in the category editor. This adds one column (`categories.icon`, migration `20261212120000`, backward compatible). The alternative is that every owner must pick an icon by hand.
2. **A dish without a photo** shows the circle in the category's tone with the category icon (the signature), not a bare text card.
3. **Quick add.** A dish with no required choice is added by the "+" at once (fewer taps for the most common order); a dish with a required choice (size, thali) opens the sheet. The alternative is that every tap on any dish opens the sheet first.

## 5. What is still needed from the owner, and what is not verified

- The owner's answer to this Direction (go, or what to change).
- The pictures: the owner generates them from `docs/menu/image-prompt-pack.md`, **Masala Dosa first** as the style lock. The design does not wait for them: without pictures every dish uses the signature circle with its category icon.
- Not verifiable by me: how it feels on his own phone, real diners, a native reading of the Hindi and Gujarati wording.

## 6. After the answer (order of work)

1. `?menu=v2` preview: top bar, offer strip, category tabs, card grid, `DishSheet` (merging `DishOptionsSheet`), brand-colour ground; `npm run icons` for the new glyphs.
2. Category icons (`iconForCategory`, the migration, the editor picker); editor typeahead and the `hostImage()` copy-on-select for library pictures; the "photos are for illustration" line; `npm run library:process` for the pictures the owner generates (OpenCV geometry check on each).
3. Evidence: Lighthouse at 4x CPU / Slow 4G and the JS-weight script for the guest menu route, axe (light and dark, en / hi / gu), text +40% in hi/gu at 360 px, 44 px targets; targeted Playwright (laptop, mobile, tablet).
4. The owner review gate preceded rollout; V2 is now the default and `?menu=v1` is the rollback path.
