# L0: layout diet spike (2026-12-05, branch `site-layout`)

Goal (PLAN section 3, D-A02): the public site at `/` must not carry the product's Material 3 / MUI / Emotion shell, and must be able to set its own `<html lang>`, fonts and CSS. Result: **approach (a), two root layouts via route groups, works and is green.**

## What changed
```
src/app/
  (site)/layout.tsx   own <html lang="hi-Latn">, imports ./site.css; no providers, no M3 tokens, no MUI/Emotion, no Roboto
  (site)/page.tsx     "/" (still blank + noindex)
  (site)/site.css     the site's own base styles (box-sizing, body, system font until D4 picks fonts)
  (app)/layout.tsx    the OLD root layout, moved unchanged (fonts, M3 tokens, EmotionRegistry)
  (app)/{admin,auth,kitchen,platform,r}/  the product, moved unchanged (URLs do not change)
  (app)/not-found.tsx + (app)/[...rest]/page.tsx   unknown address -> notFound() -> the product's 404 page, HTTP 404
  api/, robots.ts, sitemap.ts, icon files   stay at src/app/ (route handlers and metadata files need no layout)
```
`tests/unit/autonym-font.test.mjs` now reads `src/app/(app)/globals.css`. Nothing else in code pointed at the old paths (only `@/app/api/...` imports, which did not move); older docs (`00-codebase-audit.md`, `01-design-system.md`) name the old paths as history and are left alone.

## Why this way
- **(a) multi-root layouts** gives each part its own `<html>`, so `lang="hi-Latn"` for the site and `lang="en"` for the product, and the site loads none of the product's CSS/JS providers.
- **(b) thin root + providers in `(app)/layout.tsx`** was rejected: one shared `<html>` cannot carry two languages, and the font variables and first-paint CSS live on `<html>`.
- **404:** with no root layout Next cannot use `app/not-found.tsx`; `experimental.globalNotFound` exists in 15.5.29 but is experimental. A required catch-all `(app)/[...rest]/page.tsx` that calls `notFound()` keeps the exact old behaviour (branded 404, real 404 status, restaurant-aware dead links) without any flag. It never matches `/`, which belongs to the site.

## Measured (production build on this machine)
| | before (one root layout) | after |
|---|---|---|
| `/` HTML | not measured | **6.9 KB**, 1 CSS file, no font preloads, no Emotion; `lang="hi-Latn"` |
| `/admin/login` HTML | n/a | 145 KB (unchanged product) |
| `/` First Load JS | not recorded | 103 kB = Next/React runtime only (shared chunks 46.3 + 54.2 kB) |
| unknown URL, `/r/demo/not-a-real-page` | 404 + branded page | 404 + branded page (specs pass) |

## Verification
`npx tsc --noEmit` clean; `npm run lint` only the old design-system warnings; `npm run test:unit` 76/76; `npm run build` ok (31 static pages); Playwright `home-blank`, `not-found`, `removed-routes` on laptop + mobile + tablet: **48/48**; full suite on laptop: see the progress log (the full 3-viewport suite is 945 tests and was cut to the laptop viewport because free RAM was about 1.2 GB).

## Consequences for the build steps (B0 on)
- Put every site file under `src/app/(site)/` or `src/site/`; never import product providers, `@/design-system`, `EntButton`, `useLocale` or Tailwind classes that use M3 tokens (`bg-surface`, `text-m3-*`) into the site: the tokens are not loaded there, so those classes render nothing.
- Tailwind itself is still available to the site if it imports the layers in its own CSS (the config scans `src/app/**`); decide in B0.
- A link from the site into the product (there are none by D-02) would be a full page load; that is fine.
- Fonts for the site are chosen in D4 and loaded with `next/font` in `(site)/layout.tsx` only.
