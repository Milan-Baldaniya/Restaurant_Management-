# Brand: the Restonu logo, icon and default colour

The product is **Restonu** ("Scan. Explore. Enjoy."). Its logo and colours are the default look of every screen that has no look of its own.

## The artwork

The regular originals from the logo designer live in `brand/source/` (4000 x 4000 PNG): `restonu-logo.png` (full logo, transparent), `restonu-logo-on-cream.png` (the same on cream, kept for reference) and `restonu-icon.png` (icon only, transparent). The one-off Christmas master is `restonu-logo-christmas.png`, cleaned from `C:\Users\MILAN\Downloads\Natal.png` with a transparent background. Colours sampled from the regular artwork: orange **#F7761A**, cream **#FDF7EC**, black **#000000**.

`node scripts/gen-brand-assets.mjs` makes every image the app uses from those three. Run it again when an original changes. Nothing is redrawn; the images are cropped and resized, and for dark surfaces the wordmark's black is replaced by the logo's own cream.

| File | Used for |
|---|---|
| `public/brand/restonu-logo.png` | full logo (black wordmark) on light themes |
| `public/brand/restonu-logo-dark.png` | the same with a cream wordmark, on dark themes |
| `public/brand/restonu-logo-christmas.png` | Christmas full logo (black wordmark) during the 2026-12-17 through 2027-01-10 India-date window |
| `public/brand/restonu-logo-christmas-dark.png` | the Christmas logo with a cream wordmark on dark themes during that same window |
| `public/brand/restonu-icon.png` | the icon alone: the narrow sidebar and phone top bars |
| `src/components/brand/glyph.generated.ts` (made from the icon; the steam and the cloche as white-on-transparent PNGs, embedded as data URIs, with their sizes and positions) | the loader: the two icon layers, coloured by theme tokens through a CSS mask |
| `src/app/icon.png` (512), `src/app/apple-icon.png` (180, on cream), `src/app/favicon.ico` (16/32/48, the circle only: the steam is noise at tab size) | favicon and home-screen icons; Next.js adds the links by file name |

## Where each logo goes

- **The company's logo** (`BrandLogo`, `BrandIcon` in `src/components/brand/`): the public pages (home, sign-in, not-found, through `Wordmark`), the company-portal sign-in, the sidebar of **both back offices** (the restaurant's and the company's; the icon alone when the sidebar is narrow), the top bar on phones (no sidebar there), and the loaders.
- **The restaurant's own logo** (`RestaurantBrand`) stays on what the restaurant's guests see: the menu, cart, orders, and the kitchen screen. A restaurant's name is in its back office's top bar.
- **Loader** (`BrandLoader`): the original Material 3 Expressive loading indicator (a shape that morphs through seven forms while it turns), in its container variant, with the Restonu icon on it. The container disc is the icon's circle (the logo orange), the cloche is drawn on the turning shape and the steam rises from the disc, as in the artwork. Colours, all theme tokens: disc `primary-container`, turning shape `on-primary-container`, cloche and steam `primary-container` (so the icon is cut out of the shape: readable by construction in every restaurant colour and in dark mode, which `tests/unit/brand.test.mjs` proves for every preset), page `surface`. The disc is exactly at the centre of a full screen; the caption hangs below it and does not take part in the centring. It keeps turning under reduced motion. `PortalSplash` and `FoodLoader` both use it. The cloche is drawn narrower than in the artwork (42% of the disc, where the artwork has 72%) so it stays inside the narrowest form of the shape. **Fast on a hard refresh:** the two icon layers are embedded in the page (data URIs), so they are in the first paint and are never fetched (they used to arrive about a second after it); and the shape is turned by a CSS animation (`.brand-loader-spin`, `globals.css`) from the first paint, before the page's script has loaded. When the script takes over, `BrandLoader` stops that animation at the angle it had reached and the indicator's own turning and morphing carry on from there, so there is no jump. (People who ask for reduced motion get no CSS turn; the indicator's own motion, which never stops for them, takes over.)
- **Phone top bar** (both back offices, `AdminTopBar` and `PlatformTopBar`): the full logo on the left (it links home), the page name centred between the logo and the buttons (the restaurant's name under it in the restaurant's back office), and the theme button and the profile on the right. From a tablet up the page name starts at the left, beside the sidebar. The restaurant's name, the role and the plan (Free or Pro) are not written in the bar (it looked crowded): they are read in the profile menu, under the profile button, as information rows (`info: true` in `EntMenu`: readable, not clickable).
- **Phone bottom bar** (`EntNavigationBar`): the destinations share the screen width. MUI's 80px minimum per destination made five of them 400px, which pushed the first and the last 20px off a 360px phone (a Galaxy S24); a long label now ends in an ellipsis and every label is the same size, selected or not.
- **Dialogs** (`EntDialog`): only the form area scrolls; the title and the buttons stay in place. The window is `overflow: clip` (it cannot scroll, not even by script) and the body is `position: relative`, so nothing positioned inside it (the photo box's hidden file field) can stick out and make the window scrollable. That leak caused a second scrollbar, and, once the window was merely hidden, pushed the title off the top when the photo box was clicked.
- **Dark themes**: the logo has two images; `globals.css` shows the cream one when `data-theme` starts with `dark`. The first paint is always light (the theme is applied by script, as for every colour), so a dark-theme visitor sees the light logo for a moment before the page loads.
- **Christmas schedule**: `src/lib/seasonal-brand.ts` selects the Christmas pair by the India date (`Asia/Kolkata`), inclusive from **2026-12-17** through **2027-01-10**. `BrandLogo` and the public site's full-logo image use the active pair and refresh an open tab at India midnight; the regular pair is the fallback from **2027-01-11**. Icon-only marks, favicons and restaurant-owned guest logos remain on their existing pipelines.

## The default colour

`BRAND_SEED = '#F7761A'` (`src/design-system/theme/seed-presets.ts`) is the default of every restaurant that has not chosen a colour (`restaurants.brand_seed` is `null`) and of the company portal. `DEFAULT_SEED` (the Material kit's purple) still names the baseline of the static token CSS; it is not the product default.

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
