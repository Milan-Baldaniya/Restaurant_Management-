# Notes from the first attempt at the home page (v1, removed 2026-12-05)

Kept as research: measured numbers, fonts, lessons. The live plan is `docs/website/PLAN.md`; the current state is `docs/website/RESUME-HERE.md`.

## Status (2026-12-05)

The first one-page website for `/` (saffron hero with a working phone, scroll sections, plans, FAQ) was built, shipped and then **removed at the
owner's request: they did not like the design, and the new one will be made from scratch.** Nothing of it is left in `src/`.

Until the new design exists, **`/` is a blank page** (`src/app/page.tsx`: an empty `<main>`, `noindex`, nothing in the sitemap; `tests/e2e/home-blank.spec.ts`). The
owner asked for it blank, not for a simple page: the old developer hub (headline, sample tickets, four entries) is gone from `/` too. The ways in
still work at their own addresses: the demo ordering menu (`/r/demo/menu?table=5`), the menu-only demo (`/r/demo-menu?table=5`), the kitchen
(`/kitchen`), the back office (`/admin/login`); nothing on `/` links to them now. The old hub is in git at commit `9708daf`.

**The removed design is in git:** commit `93021aa` (`src/components/landing/`, `src/app/(site)/`, `public/landing/dishes/`, the specs
`tests/e2e/landing.spec.ts` and `landing-stage.spec.ts`). Its copy in English, Hindi and Gujarati is `src/components/landing/copy/` there. The
approved plan of that attempt: `C:\Users\MILAN\.claude\plans\first-analysisi-the-full-imperative-kettle.md`. Reuse from it, do not restore it.

## What stays (foundation, not design)

- **The public `/design-system` pages are gone** (`/design-system`, `/design-system/embed`, `/design-system/showcase-app` answer 404; `tests/e2e/removed-routes.spec.ts`). The component library (`src/design-system/{src,ent,theme,tokens}`) is the product's UI foundation and stays. `ThemeScope` (`src/providers/ThemeScope.tsx`, formerly `DsThemeScope`) is the global theme provider.
- **Fonts through `next/font`** (`src/app/layout.tsx`), see below; the language names have their own tiny subsets.
- **`src/lib/haptics.ts`, `src/lib/useHaptics.ts`** (vibration patterns, gating, tests in `tests/unit/haptics.test.mjs`), and the skill `immersive-web` (`.claude/skills/immersive-web/`, rule `.agents/rules/design-immersive.md`).
- **`LocaleScope`** (`src/i18n/index.tsx`): a nested language for one part of a page. **`MenuDishRow`** props `compact`, `photoOpens`, `nameAsHeading` (a real guest row inside something that is not the guest menu).
- **`EntryPage`** trims stray punctuation around the `t` secret of a table QR (`src/lib/qr-token.ts`): a link copied with a trailing `/` used to be refused as "invalid table".
- **Every page sends `X-Frame-Options: SAMEORIGIN`**; product routes (`/admin`, `/platform`, `/kitchen`, `/r`, `/auth`) send `noindex`.
- **`src/app/robots.ts`, `src/app/sitemap.ts`, `src/lib/site.ts`** (`siteUrl()`, the demo hrefs, an empty `CONTACT`).
- **`scripts/check-landing-budget.mjs`**: first-load JavaScript of `/` from the build manifest.

## Decisions that were made for the removed design (ask again before reusing)

Saffron panel on a warm cream page, a phone + QR tent + ticket hero, CSS 3D only, voice "English with Hinglish punchlines", no prices ("Talk to us"),
WhatsApp + call + form + a `/platform` Leads inbox in the first release. The owner did not like the result, so none of these is settled for the
new design; start with a new Direction (the `unslop` skill) and find out what exactly was disliked.

Still true whatever the design: Restonu sells the QR-based restaurant system to restaurant owners in India (Android first, Hindi and Gujarati
real, slow networks); no invented proof (no testimonials, logo wall, statistics or sales-uplift claims; what may and may not be claimed is in
`.claude/skills/immersive-web/references/research-2026-12.md`); no "GST compliant", "0% commission" or online-UPI claims; automatic translation
is only true in production once the translate environment keys are set on Vercel.

## Measured (Lighthouse mobile preset: 4x CPU, slow 4G)

| Page | Perf | LCP | TBT | JS | Fonts | Total | Requests |
|---|---|---|---|---|---|---|---|
| Restonu `/` before (the hub, Google font links) | 65 | 7.0 s | 400 ms | 520 KB | 857 KB | 1,471 KB | 50 |
| Removed design, live | 75 | 5.0 s | 270-310 ms | 480 KB | 235 KB | 918 KB | 40 |
| RasoiDesk | 82 | 3.6 s | 0 ms | 8 KB | 144 KB | 470 KB | 26 |
| Petpooja | 56 | 8.9 s | 670 ms | 1,291 KB | 378 KB | 2,378 KB | 95 |

**Read the numbers.** Lighthouse's default score is simulated (it replays the requests on a model of a slow phone). For any page of this app the
model is bounded below by the shared root layout, about 342 KB of gzip JavaScript that every route ships (table below), and by total bytes. With
real DevTools throttling the removed design painted its headline at 1.9 s (LCP = FCP). Reaching a simulated LCP of 3 s needs the "layout diet":
(1) load `hi`/`gu` messages only when chosen (about 55 KB for an English visitor) and split modules by route group; (2) only if still missed,
multiple root layouts (a light layout without MUI/Emotion/Ent/HCT for `/`, everything else under `(app)`). That is a refactor of every route's
layout, so it needs the owner's yes.

## First-load JavaScript (`node scripts/check-landing-budget.mjs`, gzip)

| Chunk | gzip | What |
|---|---|---|
| MUI core | 123.8 KB | |
| i18n messages | 86-90 KB | **all** messages: `en.ts` imports every module (admin, platform, kitchen...) in all three languages |
| react-dom | 53-55 KB | |
| Next runtime + Emotion | 45 KB | |
| HCT (material-color-utilities) | 13.3 KB | |
| MUI helpers | ~17.7 KB | |

## Gates for the next home page (Lighthouse mobile default)

| | Ship | Ideal (after the layout diet) |
|---|---|---|
| Perf score | >= 85 | >= 90 |
| LCP | <= 3.0 s | <= 2.0 s |
| TBT / INP | <= 200 ms | <= 150 ms |
| CLS | <= 0.02 | <= 0.02 |
| Fonts | <= 200 KB | <= 150 KB |
| First-load JS gzip | <= 250 KB | <= 150 KB |

```
npm run build
node scripts/check-landing-budget.mjs                      # first-load JS of "/"
npm run build && npx lighthouse https://<site>/ --only-categories=performance,accessibility --form-factor=mobile --chrome-flags="--headless=new"
```

## Fonts

Every face is served from this site by `next/font` (`src/app/layout.tsx`); the render-blocking Google `<link>`s are gone. Roboto Flex (the
interface, with its optical-size axis, 85 KB for Latin) and Roboto Serif (large headlines, one weight, 26 KB) are preloaded; the serif is
`display: 'optional'`, so a late font never repaints a headline (Lighthouse counts that repaint as the Largest Contentful Paint). Roboto Mono
(32 KB) and the two Indic faces (Noto Sans Devanagari 120 KB, Gujarati 112 KB, through `unicode-range`) are fetched when text in them is first
drawn. The families are reached through the `--md-ref-typeface-*` tokens (`tokens/fonts.css`, `tokens/scripts.css`).

**The language names.** Every page has the language switcher, and its Hindi and Gujarati names used to make every page download both Indic faces
(about 230 KB). They come from two tiny subsets of Noto Sans (SIL Open Font License), `public/fonts/autonym-hi.woff2` (2.9 KB) and
`autonym-gu.woff2` (2 KB), declared as the family "Restonu Language Names" in `globals.css`. When a language name (`LOCALE_META` in
`src/i18n/types.ts`) needs a glyph they do not hold, `tests/unit/autonym-font.test.mjs` fails; regenerate them from Google Fonts with the `text=`
parameter.

## Lessons from the first attempt (carry them over)

- Check heading order (Lighthouse `heading-order` is "moderate", so axe's serious-only check misses it): a mock inside a hero must not add h3s before the first h2.
- Size images for the card they are drawn in (3x the CSS size is enough): six 800 px photos were 310 KB, at 480 px they were 112 KB.
- Links that are not the next step should not prefetch (`prefetch={false}`): a visitor to `/` is not yet in the product.
- In haptics tests read the recorder with `expect.poll`, never right after `tap()` (the click lands later), wait out the 60 ms haptic gap, and force the motion tier: an unforced tier can drop to `static`, which never vibrates, on a busy machine.
