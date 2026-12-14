# i18n API contract (X1 provides; G5 / G6 / S4 consume)

Owner: agent X1. Status 2026-12-14: everything below exists, type-checks and is covered by `tests/unit/i18n-*.test.mjs`. Nothing about message
text, `Locale`, or the shape of `useLocale()` changed.

## 1. `LocaleProvider` (`src/i18n/index.tsx`, client)

```tsx
<LocaleProvider
  initial={{ locale: 'hi', allowedLocales: ['en', 'hi'], currency: 'INR' }}   // all optional
  messages={{ locale: 'hi', dictionary }}                                     // optional
>
```

* `initial.locale` is the language of the FIRST render on the server and on the client. Pass the same value to both (it is a prop of a Server
  Component, so React serialises it for you): no flash, no hydration mismatch. Without `initial` the first render is English and the visitor's
  language is applied after mount (today's behaviour, unchanged).
* `initial.allowedLocales`: the languages the restaurant offers (English is always added). `initial.currency`: the restaurant's ISO code
  (`currency()` uses it when no code is given). Both are only starting values; `setAllowedLocales` / `setCurrencyCode` still work.
* `messages.dictionary` is flat: full key to string (`'menu.add': 'जोड़ें'`), values keep their `{placeholders}`. While the active locale equals
  `messages.locale`, that dictionary is the ONLY source of that language: a key missing from it reads as English, never as the registry's copy of
  the same language. Server HTML and client first render therefore read the same words by construction. When the visitor switches language
  (`setLocale`) the provider leaves the seed and reads the registry (the surface's own `hi` / `gu` chunk, section 3). English needs no seed
  on the guest surface: its English is in the bundle.
* Nesting: a page may render its own `LocaleProvider` (with `initial` / `messages`) inside the app's root provider
  (`src/app/(app)/EmotionRegistry.tsx`, which has no props). The inner one shadows the outer one for its subtree and owns `<html lang>` while
  mounted.
* After mount the provider still runs the browser's detection: `?lang=`, then `localStorage['rm:v1:locale']`, then `navigator.language`,
  restricted to `allowedLocales`. If it disagrees with `initial.locale` the language switches once, as the old provider switched from English.
  A language is shown once its words are loaded (until then the page keeps the language it has).
* `setLocale(l)` saves localStorage AND the cookie `rm-locale=<l>; Max-Age=31536000; Path=/; SameSite=Lax` (`; Secure` on https). On mount a
  choice that exists only in localStorage is copied to the cookie, so the server sees it from the next request on.

## 2. `src/i18n/server.ts` (no `'use client'`; import it from Server Components and route handlers)

```ts
import { resolveLocaleFromRequest, getSurfaceMessages } from '@/i18n/server';

const h = await headers();
const locale = resolveLocaleFromRequest({
  cookie: h.get('cookie'),                 // the raw Cookie header, or just the rm-locale value
  acceptLanguage: h.get('accept-language'),
  lang: searchParams.lang,                 // optional: ?lang= beats the saved choice, as in the browser
  allowed: restaurant.enabledLocales,      // optional: defaults to every shipped language
});                                        // 'en' | 'hi' | 'gu'

const dictionary = await getSurfaceMessages('guest', locale);   // Promise<Readonly<Record<string, string>>>

<LocaleProvider initial={{ locale, allowedLocales: restaurant.enabledLocales, currency: restaurant.currency }}
                messages={locale === 'en' ? undefined : { locale, dictionary }}>
```

* `resolveLocaleFromRequest` is the browser's rule: `lang`, then the `rm-locale` cookie, then the primary (highest q) `Accept-Language` tag
  (`navigator.language` is the same thing), then English; a language not in `allowed` is skipped. Reading `cookies()` / `headers()` makes the
  route dynamic; the guest routes already are (`searchParams`).
* `getSurfaceMessages(surface, locale)`, `surface` in `'guest' | 'admin' | 'kitchen' | 'platform' | 'auth'`, returns flat `key -> string` of
  exactly the keys the code of that surface uses (an import-closure scan of the surface's route files, `scripts/i18n-surfaces.mjs`; a template
  such as `order.status.${s}` counts as every key under `order.status.`). A key the language has no translation for is left out. Cached per
  `(surface, locale)` in the server process; the object is frozen. Measured size of the guest dictionary: see `docs/perf/results/x1-*.json`.
* The nested provider must be inside the `(app)` root layout, as every page is.

## 3. How words reach a page (for everyone adding text)

* A namespace is a folder `src/i18n/messages/ns/<namespace>/` with `en.ts` (source of truth), `hi.ts`, `gu.ts` (typed `typeof en`, so a missing key
  fails `tsc`). `MessageKey` is derived from the English files with `import type` (zero runtime). `src/i18n/messages/modules/<x>.ts` stay as
  barrels `{ en, hi, gu }` for tests and for the two places that show text in a language other than the page's (they load all three).
* A SURFACE is a part of the app that loads together. Its layout imports `@/i18n/surfaces/<surface>` (`guest` in `r/[slug]/layout.tsx`, `admin`,
  `kitchen`, `platform` in their layouts). That module registers the English of the namespaces the surface uses, statically (the first render has
  words), and the `hi` / `gu` versions as one lazy chunk each. The root provider registers `base` (namespaces every page needs) itself.
* Language in use: the first surface to register reads `?lang=` / `localStorage` / `navigator.language` and starts fetching that language
  immediately, before React renders; the provider's `setLocale` does the same on a switch. `t()` falls back: seed, then the language, then
  English, then the key.
* New string: add the key to the three `ns/<namespace>/*.ts` files, use `t('<namespace>.<path>')`. A new namespace: add its folder, add it to
  `messages/types.ts` and `catalog.ts`, then `node --experimental-strip-types --no-warnings scripts/i18n-surfaces.mjs --write`.
  Using a namespace the page's surface does not register is caught by `scripts/i18n-surfaces.mjs --check` (also run by
  `tests/unit/i18n-surfaces.test.mjs`) and, if it slips through, by `console.error` in development and an on-demand fetch in production (a flash).
* `FLAGS.EAGER_I18N` (`NEXT_PUBLIC_RM_EAGER_I18N=1`, build-time) is the escape hatch: every registration also fetches every namespace (English and the
  languages in use) from the catalog. It repairs a missing registration; it does not restore the old single-chunk layout.

## 4. Unchanged

Message text; `Locale` / `LOCALES` / `LOCALE_META`; `useLocale()` (`t`, `currency`, `number`, `time`, `date`, `locale`, `allowed`, `setLocale`,
`setAllowedLocales`, `setCurrencyCode`); `LocaleScope`; the output of `formatCurrency` / `formatNumber` / `formatTime` / `formatDate`.
