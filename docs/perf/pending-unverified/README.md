# G6 + S6: written, NOT shipped (no browser test ran before the owner's deadline)

Rule from the owner: no feature may break. These two items were typechecked (tsc), eslinted and unit tested (738/738) but their end-to-end specs
were stopped before they finished, so they were taken out of the code and parked here.

* **G6** (guest-only services: a thin `fetch` RPC client instead of supabase-js, plus lazy DishSheet / v1 menu / not-found hook): parity of RPC names,
  arguments, headers and error mapping is covered by `tests/unit/guest-services-rpc.test.mjs` (fake fetch). The bundle effect is NOT proven: the
  integrated build with G6 + S6 showed guest menu 413.5 KB vs 418.4 KB; the not-found hook (`useRestaurantFromPath`) was the remaining import of the
  full services barrel.
* **S6** (lazy admin dialogs via `src/lib/lazy.tsx`): /admin/menu 473.3 to 447.6 KB gzip in that build.

To apply: `git apply docs/perf/pending-unverified/g6-s6-modified-files.patch`, copy `new-files/*.txt` back to their paths (drop the `.txt`; the file name is the path with
`/` replaced by `__`), then run: tsc, unit tests, and e2e on mobile + laptop: ordering, guest-menu-v2, guest-dish-sheet-v2, guest-entry, portal-splash,
guest-ssr (playwright.ssr.config.ts), admin-catalog (dish editor / import / offer editor dialogs), admin-library, kds. Ship only if all pass.
