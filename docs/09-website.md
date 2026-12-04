# The home page: Restonu's own one-page website

`/` is the product's website for restaurant owners (it replaced the old developer hub). The kitchen (`/kitchen`), the back office
(`/admin/login`), the demo restaurants (`/r/demo`, `/r/demo-menu`) and QR links (`/r/<slug>?table=N&t=<token>`) are unchanged and are
reachable from it. This file records the decisions, the measured baseline and the gates; it grows with each phase.

## Decisions (owner, 2026-12-05)

- **One page at `/`**, selling the QR-based restaurant system: table QR, guest menu in English/Hindi/Gujarati (typed once, translated automatically), ordering (Pro), kitchen display, back office (menu, offers, tables and QR, staff, invoices), each restaurant's own logo and colour.
- **Hero:** a phone showing the real guest menu (dishes in a 3D coverflow), a scannable QR table tent and the kitchen ticket; saffron panel (the logo orange `#F7761A`) on a warm cream page. The hero and the story below it are one sticky phone: Scan, Explore, Enjoy, Run.
- **3D:** CSS 3D made of real product objects. No three.js/WebGL in v1.
- **Voice:** English with Hinglish punchlines (`lang="hi-Latn"`), proper Hindi and Gujarati translations (native review by the owner).
- **Lead:** WhatsApp, call, and a form that lands in a Leads inbox in `/platform` (first release). **No prices**: "Talk to us".
- **No invented proof:** no testimonials, logo wall or statistics; the live demo, the kitchen screen and the back office are the proof. What may and may not be claimed: `.claude/skills/immersive-web/references/research-2026-12.md`.
- **The public `/design-system` pages were removed** (`/design-system`, `/design-system/embed`, `/design-system/showcase-app` answer 404). The component library (`src/design-system/{src,ent,theme,tokens}`) is the product's UI foundation and stays; the docs viewer, its 45 card renderers, templates, UI kits, showcase and their generator scripts are deleted. `ThemeScope` (`src/providers/ThemeScope.tsx`, formerly `DsThemeScope`) is the global theme provider.
- How motion, 3D and haptics are built here: the `immersive-web` skill and `.agents/rules/design-immersive.md`.

## Baseline (2026-12-05, Lighthouse mobile preset: Moto G Power 2022, 4x CPU, slow 4G, live site)

| Page | Perf | LCP | TBT | JS | Fonts | Total | Requests |
|---|---|---|---|---|---|---|---|
| Restonu `/` (the old hub) | 65 | 7.0 s | 400 ms | 520 KB | 857 KB | 1,471 KB | 50 |
| RasoiDesk | 82 | 3.6 s | 0 ms | 8 KB | 144 KB | 470 KB | 26 |
| Petpooja | 56 | 8.9 s | 670 ms | 1,291 KB | 378 KB | 2,378 KB | 95 |

The old hub's LCP element was its lead paragraph: the text waited for web fonts (two render-blocking Google `<link>`s plus four `next/font` families).

## First-load JavaScript of `/` (`node scripts/check-landing-budget.mjs`, gzip, after the design-system removal)

Total 358.6 KB without the `nomodule` polyfills: the shared root layout and framework 342 KB, the page's own code 16 KB. Where it goes:

| Chunk | gzip | What |
|---|---|---|
| `949-*.js` | 123.8 KB | MUI core |
| `3495-*.js` | 86.2 KB | **all i18n messages**: `en.ts` imports every module (admin, platform, kitchen...) in all three languages |
| `4bd1b696-*.js` | 53.0 KB | react-dom |
| `1255-*.js` | 45.2 KB | Next runtime + Emotion |
| `2829-*.js` | 13.3 KB | HCT (material-color-utilities) |
| MUI helpers | ~17.7 KB | |

Layout-diet options, in order (decided at the end of phase 1 from the numbers): (1) fonts to `next/font` (self-hosted, static weights, Indic subsets not preloaded) and the demo phone as a lazy island; (2) load `hi`/`gu` messages only when those languages are chosen (about 55 KB for an English visitor) and split modules by route group; (3) only if the gates are still missed: multiple root layouts (a light `(site)` layout without MUI/Emotion/Ent/HCT for `/`, everything else under `(app)`).

## Gates (Lighthouse mobile default: 4x CPU + slow 4G)

| | After the fonts fix | Ship | Ideal (after the layout diet) |
|---|---|---|---|
| Perf score | - | >= 85 | >= 90 |
| LCP | <= 3.5 s | <= 3.0 s | <= 2.0 s |
| TBT / INP | <= 300 ms | <= 200 ms | <= 150 ms |
| CLS | <= 0.02 | <= 0.02 | <= 0.02 |
| Fonts | <= 200 KB | <= 200 KB | <= 150 KB |
| First-load JS gzip | shared + own | <= 250 KB | <= 150 KB |

The page's own JS <= 90 KB gzip (<= 35 KB before the hero is interactive); the LCP image <= 80 KB. Floor profile (6x CPU + slow 4G): hero text and poster usable without JS, WebGL or haptics.

## Measuring

```
npm run build
node scripts/check-landing-budget.mjs                      # first-load JS of "/"
node scripts/check-landing-budget.mjs --max-total-kb=250   # fail over a budget
npx lighthouse https://<site>/ --only-categories=performance --form-factor=mobile --chrome-flags="--headless=new"
```

## Measured after the stage (2026-12-05, production build on localhost, Lighthouse mobile preset)

| | Old hub | Now |
|---|---|---|
| Perf score (simulated throttling) | 65 | 73 |
| LCP, simulated (Lantern) | 7.0 s | about 6.3 s |
| LCP, DevTools throttling (4x CPU, slow 4G applied to the real page load) | - | 1.9 s (equal to FCP) |
| TBT | 400 ms | 140 ms |
| Fonts | 857 KB | 237 KB |
| Scripts / total transferred | 520 KB / 1,471 KB | 480 KB / 1,122 KB |

**Read the two LCPs together.** Lighthouse's default score is simulated: it replays the page's requests on a model of a slow phone, and for this page that model is bounded below by the shared root layout (MUI, Emotion, Ent, the i18n messages: about 342 KB gzip that every route ships) plus the total bytes. The page painted its headline at 1.9 s when the same throttling was applied to a real load. The simulated gate (LCP <= 3.0 s, score >= 85) will not be met by anything on the page; it needs the layout diet above. That is a refactor of every route's layout, so it waits for the owner's yes.

Links on the page use `prefetch={false}` (and `NoPrefetchLink` for the two hero buttons): a visitor to the home page is not yet in the product, and prefetching the demo menu, the sign-in page and the kitchen would pull their bundles over the same slow link before the page is idle.

## Small fixes shipped with the removal

- `EntryPage` trims stray punctuation around the `t` secret of a table QR (`src/lib/qr-token.ts`): a link copied with a trailing `/` used to be refused as "invalid table".
- Every page now sends `X-Frame-Options: SAMEORIGIN` with no exception (the embed that needed one is gone).

## Fonts (phase 1)

Every face is served from this site by `next/font` (`src/app/layout.tsx`); the two render-blocking Google `<link>`s are gone. Roboto Flex (the interface, with its optical-size axis, 85 KB for Latin) and Roboto Serif (the home headline only, one weight, 26 KB) are the only faces preloaded. The serif is `display: 'optional'`: if it has not arrived a moment after the first paint, the headline keeps its metric-matched fallback for that visit instead of repainting later (Lighthouse counts that repaint as the page's Largest Contentful Paint), and the font is cached for the next one. Roboto Mono (32 KB) and the two Indic faces (Noto Sans Devanagari 120 KB, Gujarati 112 KB, through `unicode-range`) are fetched when text in them is first drawn. The families are reached through the `--md-ref-typeface-*` tokens (`tokens/fonts.css`, `tokens/scripts.css`).

**The language names.** Every page has the language switcher, and its Hindi and Gujarati names used to make every page download both Indic faces (about 230 KB). They now come from two tiny subsets of Noto Sans (SIL Open Font License), `public/fonts/autonym-hi.woff2` (2.9 KB) and `autonym-gu.woff2` (2 KB), declared as the family "Restonu Language Names" in `globals.css`. When a language name (`LOCALE_META` in `src/i18n/types.ts`) needs a glyph they do not hold, `tests/unit/autonym-font.test.mjs` fails; regenerate them from Google Fonts with the `text=` parameter (the names and their short forms, as UTF-8 in the URL).

## The stage (phase 2)

`HeroStage` (`src/components/landing/sections/`): a working phone (`PhoneDemo`: popular dishes in a snapping row, the phone's own language, Add, Place order), the kitchen ticket that arrives beside it, the QR card (a scannable code of table 5 of the demo restaurant, drawn on the server) and, on a phone that can vibrate, the vibration switch. Only the phone turns: a resting pose of a few degrees in the `full` tier, and a mouse tilts it by at most 4 degrees; nothing moves by itself. The popular row turns its cards by scroll position in CSS (`animation-timeline: view()`, Chrome 115, Safari 26, Firefox 159) and stays flat elsewhere. The tier (`static`, `lite`, `full`; `src/components/landing/motion/useMotionTier.ts`) is written to `<html data-motion>`; a test forces one with `window.__RESTONU_MOTION_TIER__`. Haptics: `src/lib/haptics.ts` (rules and tests in `tests/unit/haptics.test.mjs`), reached through `useHaptics`.

The phone's text is not part of the page's heading outline (Lighthouse's `heading-order` failed on it once): "Popular" is a label and the dish name is plain text (`nameAsHeading={false}`); `landing.spec.ts` checks that the page's headings go down one level at a time. The phone's rows are the real `MenuDishRow` (with `compact`, `photoOpens={false}` and `nameAsHeading={false}`, so it has the phone's sizes, no photo dialog and no heading) and the real `AddButton` and `QuantityStepper`, inside a `LocaleScope` (`src/i18n/index.tsx`), so the phone speaks its own language while the page keeps the visitor's. The order is local to the page and never touches the demo restaurant's cart.

## Photo credits (the six dishes on the phone)

Licensed stock photographs, free for commercial use without credit (Pexels License, Unsplash License), named out of courtesy and cropped to 4:3 WebP: Anil Sharma (paneer tikka), Jack Baghel (masala dosa), Umesh Soni (pav bhaji, Unsplash), Anand Raj (veg thali), kailash kumar (gulab jamun), Abhinav Singh (masala chai). They are the same photographs the demo restaurant `raju` shows (`docs/08-guest-menu.md`), copied to `public/landing/dishes/` and re-encoded as 480x360 WebP (about 3x the 152 px card the phone draws them in; 112 KB for all six, from 310 KB at 800x600, which Lighthouse listed as 314 KB of oversized images).
