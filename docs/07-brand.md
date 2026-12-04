# Brand: the Restonu logo, icon and default colour

The product is **Restonu** ("Scan. Explore. Enjoy."). Its logo and colours are the default look of every screen that has no look of its own.

## The artwork

Three originals from the logo designer live in `brand/source/` (4000 x 4000 PNG): `restonu-logo.png` (full logo, transparent), `restonu-logo-on-cream.png` (the same on cream, kept for reference) and `restonu-icon.png` (icon only, transparent). Colours sampled from them: orange **#F7761A**, cream **#FDF7EC**, black **#000000**.

`node scripts/gen-brand-assets.mjs` makes every image the app uses from those three. Run it again when an original changes. Nothing is redrawn; the images are cropped and resized, and for dark surfaces the wordmark's black is replaced by the logo's own cream.

| File | Used for |
|---|---|
| `public/brand/restonu-logo.png` | full logo (black wordmark) on light themes |
| `public/brand/restonu-logo-dark.png` | the same with a cream wordmark, on dark themes |
| `public/brand/restonu-icon.png` | the icon alone: the narrow sidebar and phone top bars |
| `public/brand/restonu-glyph-steam.png`, `restonu-glyph-cloche.png` (white on transparent, cut from the icon; their sizes are in `src/components/brand/glyph.generated.ts`) | the loader: the steam and the cloche, coloured by theme tokens through a CSS mask |
| `src/app/icon.png` (512), `src/app/apple-icon.png` (180, on cream), `src/app/favicon.ico` (16/32/48, the circle only: the steam is noise at tab size) | favicon and home-screen icons; Next.js adds the links by file name |

## Where each logo goes

- **The company's logo** (`BrandLogo`, `BrandIcon` in `src/components/brand/`): the public pages (home, sign-in, not-found, through `Wordmark`), the company-portal sign-in, the sidebar of **both back offices** (the restaurant's and the company's; the icon alone when the sidebar is narrow), the top bar on phones (no sidebar there), and the loaders.
- **The restaurant's own logo** (`RestaurantBrand`) stays on what the restaurant's guests see: the menu, cart, orders, and the kitchen screen. A restaurant's name is in its back office's top bar.
- **Loader** (`BrandLoader`): the original Material 3 Expressive loading indicator (a shape that morphs through seven forms while it turns), in its container variant, with the Restonu icon on it. The container disc is the icon's circle (the logo orange), the cloche is drawn on the turning shape and the steam rises from the disc, as in the artwork. Colours, all theme tokens: disc `primary-container`, turning shape `on-primary-container`, cloche and steam `primary-container` (so the icon is cut out of the shape: readable by construction in every restaurant colour and in dark mode, which `tests/unit/brand.test.mjs` proves for every preset), page `surface`. The disc is exactly at the centre of a full screen; the caption hangs below it and does not take part in the centring. It keeps turning under reduced motion. `PortalSplash` and `FoodLoader` both use it. The cloche is drawn narrower than in the artwork (42% of the disc, where the artwork has 72%) so it stays inside the narrowest form of the shape.
- **Dark themes**: the logo has two images; `globals.css` shows the cream one when `data-theme` starts with `dark`. The first paint is always light (the theme is applied by script, as for every colour), so a dark-theme visitor sees the light logo for a moment before the page loads.

## The default colour

`BRAND_SEED = '#F7761A'` (`src/design-system/theme/seed-presets.ts`) is the default of every restaurant that has not chosen a colour (`restaurants.brand_seed` is `null`) and of the company portal. `DEFAULT_SEED` (the Material kit's purple) still names the baseline of the static token CSS that the design-system documentation shows; it is not the product default.

Every other seed contributes only its **hue** (Material's tonal-spot scheme), which would turn this orange into a muted brown (#8C4E29). The brand seed alone is built with Material's **content** scheme (`hct.ts`), so the logo's orange survives:

| Role | Light | Dark |
|---|---|---|
| primary container | **#F7761A** (the logo orange, dark text 4.5:1) | **#F7761A** |
| primary (buttons, links) | #9C4500, a vivid burnt orange (white text 6.4:1) | #FFB68E |
| surface | #FFF8F6, warm cream | #1C110B |

`scripts/check-presets.mjs` and `tests/unit/brand.test.mjs` check the contrast of every text pair in all four modes (light, dark, and both high-contrast schemes).

**First paint.** The static CSS carries the kit's purple and the brand colour is applied by script after load, which would flash purple on every page. The server therefore also sends the brand scheme as one rule, `:root:not([data-theme])`, that applies only until the script sets `data-theme` (`src/design-system/theme/brand-css.ts`, injected in `src/app/layout.tsx`). Both it and the script read their values from the same function (`seed-vars.ts`), so they cannot disagree.

**Changing the brand colour later.** Change `BRAND_SEED` here, in `hct.ts` (its own copy of the constant, for the scripts that load it as plain ESM) and in `tests/e2e/brand.spec.ts`, replace the originals in `brand/source/`, and run `node scripts/gen-brand-assets.mjs`.

## Reset to default (2026-12-05)

There were no real customers, so every saved colour was put back to the default: no restaurant has a `brand_seed`, and the one company account that had saved a black-and-white portal theme (`user_metadata.platform_colour`) had it cleared. A colour remembered in a browser under the old key is ignored (the device key is now `rm:v2:platform-colour`).
