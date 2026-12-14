# G4 + G5: the server-drawn guest menu

Status: built behind `GUEST_SSR` (default `off`, `src/lib/flags.ts`). Read `docs/perf/PROGRESS.md` for the program, this file for how this item works.

## What changes for the guest
Nothing but the splash. The QR link `/r/<slug>?menu=v2&table=N&t=<token>` and `/r/<slug>/menu` are drawn by the server with the real menu (and its first plates as real `<img>`
tags) in the first HTML. No `guest_entry` call from the browser, no `/menu` redirect hop, no `guest_menu`/`guest_offers` call from the browser before the screen is up.
The address is tidied to `/r/<slug>/menu` after hydration (`history.replaceState`, same end state as before).

## Switches
| Switch | Effect |
|---|---|
| `RM_GUEST_SSR=on` / `off` / `slugs:raju,patel-fastfood` (env, read per request) or `DEFAULT_GUEST_SSR` in `src/lib/flags.ts` | on for all / none / those restaurants |
| `?ssr=0` on the link | this visit uses the old client path |
| `?menu=v1` | old client path (the v1 menu is drawn only by the browser's version switch) |
| slug `demo`, `demo-menu` | old path (in-memory data) |
| any server-side failure (database down, RPC error) | old path for that visit (the page logs one line) |

## Files
- `src/lib/guest/server-data.ts` (`server-only`): cookie-less anon client; `getEntry` (React `cache`, per request only, same RPC and `parseTableParam` rules as `resolveEntry`);
  `getGuestMenuData` (`unstable_cache`, key `['guest-menu'|'guest-offers', id]`, `revalidate: 60`, tag `guest:<id>`, caches the MAPPED output). Test seam: `SUPABASE_SERVER_URL`
  is honoured ONLY with `GUEST_E2E_STUB=1`.
- `src/lib/guest/render.tsx`: `renderGuestMenu` / `guestMetadata` (shared by `r/[slug]/page.tsx` and `r/[slug]/menu/page.tsx`).
- `src/lib/guest/theme-css.ts`: the restaurant colour for the first paint (`:root:not([data-guest-seed])`, `!important`, light + `prefers-color-scheme:dark`), memoised per seed.
- `src/lib/guest/ssr-optout.ts`, `structural.ts`: pure helpers (unit tested).
- `src/components/guest/GuestBootstrap.tsx` (+ `GuestLocaleFrame.tsx`): provides `{restaurant, table, categories, offers}`; once after hydration: `rememberMenuVersion`, `saveEntry`, tidy the address.
  `table` is three-state: object, `null` (takeaway), `undefined` (unknown yet: `/menu` before storage is read; the top bar keeps its height and says nothing).
- `useGuestEntry` returns the bootstrap entry synchronously and skips its first refresh; `useMenuBrowse` starts `ready`, skips the first fetch, refreshes quietly once after ~3.5 s
  (idle) and on tab return after 60 s; the previous `load` object is kept when the answer is structurally equal; a failed refresh changes nothing.
- `EntryPage` takes `initial` (a wrong link found by the server) so "no such table / inactive" are in the first HTML too.
- `src/app/api/admin/revalidate-menu/route.ts` + `src/lib/services/supabase/revalidate.ts` (`kickRevalidate`, client, debounced 500 ms, flushes on page hide).

## Cache rules
- The table-token check is per scan: `guest_entry` is called on every request and never cached across requests.
- The menu is a display copy: `place_order` re-prices on the server, so a stale menu can only be shown, not charged. The 60 s TTL is the safety net; the owner's save purges it.
- Hit or miss of a request: `data-rm-server-timing="entry;dur=..., menu;dur=...;desc=hit|miss|stale"` on a hidden span (a page cannot set `Server-Timing` in Next 15.5).

## Tests
`NEXT_DIST_DIR=.next-g5 npx next build` then
`PW_PORT=3112 SSR_STUB_PORT=3213 NEXT_DIST_DIR=.next-g5 npx playwright test -c playwright.ssr.config.ts --project=mobile --project=laptop`.
Flag-off guard: `guest-menu-v2.spec.ts`, `portal-splash.spec.ts` with the normal config. Unit: `node --experimental-strip-types --no-warnings --test tests/unit/guest-ssr.test.mjs`.
