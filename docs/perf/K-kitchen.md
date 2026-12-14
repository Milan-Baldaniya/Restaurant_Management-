# K: the kitchen display stops doing wasted work (K3, K1, K2, K0 leftover)

Agent K, 2026-12-14. Flag: `FLAGS.KDS_INCREMENTAL` (`NEXT_PUBLIC_RM_KDS_INCREMENTAL=1`), default OFF. K3 (render) and K1 (database) need no flag.

## What was built

| Item | Files | State |
|---|---|---|
| K3 render | `src/components/kds/useNow.ts` (external store, `useNow`, `useNowSelector`, `useAgeTone`), `KdsTicketCard.tsx` (`TicketClock` leaf, `React.memo`), `KdsOrderDetailSheet.tsx` (`SheetAge` leaf, memo, no `useNow` at the top), `KdsPage.tsx` (stable handlers through `useStableCallback`), `useStableCallback.ts` | live, no flag, same markup and attributes |
| K1 DB | `supabase/migrations/20261214130000_kitchen_incremental.sql`, rollback `supabase/rollbacks/20261214130000_kitchen_incremental.down.sql`, `tests/db/kitchen-incremental.test.mjs` (13 tests) | APPLIED live 2026-12-14 |
| K2 client | `src/lib/services/supabase/kitchen.ts` (`legacyKitchen` unchanged, `incrementalKitchen` new), `kitchen-state.ts` (pure reducer), `tests/unit/kitchen-state.test.mjs` (33 tests), `types.ts` (`KitchenSnapshot.historyLoaded?`, `KitchenHistoryService`), `KdsPage.tsx` (loads History on open) | behind the flag, OFF |
| K0 leftover | `docs/perf/plans/realtime-insert-payload.json` | done |

## K3: why a ticket was redrawn every second, and what changed

Before: `KdsTicketCard` called `useNow()` (a `useState` fed by one shared 1 s interval) and was not memoised, so every second every ticket function ran, rebuilt its whole subtree (lines, buttons, status pill) and reconciled it, although only the digits of the clock differ. The detail sheet also called `useNow()` at its top: after the first time it was opened it kept re-rendering its whole (closed) dialog tree every second, because it keeps `shown` for the fade-out.

After:
- `useNow.ts` is an external store read through `useSyncExternalStore` (one interval, started by the first listener, stopped with the last). `getNow()` is the snapshot (renewed if nobody listens and it is older than 1 s, so it stays the same value while React renders).
- `useAgeTone(createdAt)`: the snapshot is the tone string, so a card is redrawn only when the order crosses 10 or 20 minutes.
- `TicketClock` is a leaf that renders the `role="timer"` span (same classes, `aria-label`, `data-testid="kds-timer"`, `formatClock`). It is the only part of a ticket that changes every second. The sheet reuses it (`SheetAge`).
- `React.memo` on the ticket card and on the sheet; `KdsPage` passes handlers with a stable identity (`useStableCallback`: `useInsertionEffect` keeps the latest function in a ref).
- Server snapshot of the store is `0` ("just now"), so a server render and the hydration pass agree, then the real time arrives. The kitchen board itself is never server-rendered (it appears after the first read).
- Unchanged on purpose: `KdsHeader`'s connection indicator and `WaiterAlertBanner` still call `useNow()` and redraw only themselves once a second (a handful of nodes).

Same pixels: no class, attribute or element changed in the ticket (the timer span, the `data-age`, `data-status`, `data-order`, `data-number` attributes are the same); the sheet's age chip is the same markup produced by a child component.

## K1: the three functions

- `kitchen_snapshot(p_restaurant uuid, p_history integer default 200)`: the old one-argument signature is dropped in the same migration (one function, no ambiguous overload). The old call `kitchen_snapshot(p_restaurant := x)` answers the same JSON (test 2 compares it with the old function's own query rebuilt inline; the same comparison passed against the OLD function before the migration, so the oracle is sound). `p_history = 0` leaves out the closed orders; `n` returns the n newest; negative means none; null means 200; never more than 200.
- `kitchen_orders(p_restaurant uuid, p_ids uuid[])`: `app.order_json` for up to 50 ids (the array is cut with `p_ids[1:50]`) of THIS restaurant, oldest first; closed orders are returned too when asked for by id. Another restaurant's ids return `[]`.
- `kitchen_history(p_restaurant uuid, p_limit integer default 200)`: closed orders, newest first, same cap.
- Security is copied from the snapshot: `SECURITY DEFINER`, `search_path = ''`, `app.require_member` then `app.require_module(..., 'kitchen')`, `revoke ... from public, anon`, `grant execute ... to authenticated, service_role` (the ACL equals `kitchen_toggle_checked`'s, which test 13 asserts). `order_json` was not touched (D1 stays deferred by the stop rule).

## K2: how the board is kept (flag on)

1. First read: `kitchen_snapshot(p_history := 0)` (open orders and open waiter calls only).
2. Realtime `orders`: UPDATE for a known id patches `status, on_hold, accepted_at, closed_at, prep_checked` from `new` (a row that does not carry them is not trusted: the order is read). INSERT, or an UPDATE for an unknown id, is read through `kitchen_orders` (batched 100 ms, at most 50 per call). A changed `table_id` (the table was deleted) patches and reads. DELETE removes by the primary key only. A late echo with an earlier status is ignored (an order only moves forward; cancelled is the one jump).
3. Realtime `waiter_calls`: applied from the row, no read. Acknowledged (`acknowledged_at` set) removes it.
4. Own actions apply the answer (`setStatus`/`setHold` now `select` the row; `toggleChecked` uses the order JSON the RPC already returned; `acknowledgeWaiter` removes the call) and no longer trigger a full read; the Realtime echo is an idempotent patch.
5. Staleness guard (`EventLog`): every event and every own action numbers its order id; an answer that was asked for before a newer event for that id is not applied over it (and a full read never removes an order the board just learned of).
6. Safety net: a full read of the OPEN orders every 60 s while healthy, every 5 s while Realtime is down, on tab visible and on `online`, and **immediately when the server's "Subscribed to PostgreSQL" system message arrives** (the K0 finding: events committed before that message are not delivered, and it lags `SUBSCRIBED` by 0.35 to 2.9 s). If that message has not come 4 s after `SUBSCRIBED` the read runs anyway. A tiny `kitchen_orders(p_ids := [])` confirms reachability when nothing else has answered for 8 s, so the header's 20 s "Offline" rule keeps meaning "cannot reach the service" while the board is quiet.
7. History: the History view calls `loadHistory` when it opens (`kitchen_history`), shows the existing `FoodLoader` until it arrives, and afterwards keeps it current from events (an order that closes moves from the board to the history; orders that closed before History was opened are kept too). `KitchenHistoryService` is NOT a method of `KitchenService`, so the lazy demo facade (`demo-facade.ts`, X1) does not have to list it.
8. Structural sharing: every update keeps the same object for every order that did not change (`sameJson` compares timestamps as instants), so `React.memo` holds.

## Not done / decisions

- No `order_json` rewrite (stop rule, D0). No unpublishing of `order_items` (not measured).
- Flag-off behaviour is byte-for-byte today's `legacyKitchen`; it still replaces the whole snapshot with `JSON.stringify` and, when a ticket changes, every order object is new (so the K3 memo only helps with the per-second tick there).

## Measurements (2026-12-14)

K3, BEFORE (measured: baseline build `.next-perf` on :3190, the real `/kitchen` page of the e2e-live kitchen login, the kitchen RPCs answered by a fixed 30-ticket board, CPU throttled 4x, 3 runs of a 10 s idle window; harness `scratchpad/k3-measure.mjs`, fake React DevTools hook for commits and rendered components, CDP `Performance.getMetrics`, `longtask` observer):
- commits per second: 1 (all three runs)
- components rendered per second: 982 (9,820 per 10 s; ~33 per ticket per second), DOM mutations per second: 30 (only the 30 clock texts)
- main-thread task time per 10 s: 4,168 / 2,753 / 3,242 ms (median 3,242), script 3,554 / 2,412 / 2,766 ms, layout 60-128 ms
- idle long tasks (over 50 ms) per 10 s: 9 / 10 / 8, totalling 3,536 / 2,393 / 2,752 ms
K3, AFTER: NOT measured (the lead forbade a second build; the build under way was stopped, `.next-k` deleted, lock released). Inference from the code: still 1 commit per second (a shared tick that updates several `useSyncExternalStore` listeners is one batched commit), but the components rendered per second fall from ~982 to about the 30 `TicketClock` leaves plus the connection indicator and the alert banner (a few dozen), because the memoised ticket and its subtree are no longer rendered. DOM mutations stay 30 per second (the same clock text). Only 2 tickets (10 and 20 minutes) re-render at a tone change. Re-run `node scratchpad/k3-measure.mjs <url> after 3 10000 4` after the integrated build to confirm.

K1 (measured, `docs/perf/plans/k1-before-after.json`, DB time only, role authenticated, N=10): e2e-orders (147 open + 147 closed): old snapshot 31.3-34.8 ms and 260,236 B (294 orders, 885 B each); new `p_history := 0` 15.7 ms and 125,057 B; `kitchen_history` 14.8 ms and 135,181 B (only when the History view opens); `kitchen_orders` for 1 order 0.88 ms and 1,037 B, for 10 orders 1.75 ms and 8,676 B. e2e-perf (7 + 40): 7.1-7.5 ms and 67,850 B before; active-only 1.95 ms and 9,855 B. e2e-live (17 + 1): 3.3 ms and 15,877 B before; active-only 2.9 ms and 14,996 B.
A real board (about 30 open + 200 closed, about 885 B each) is about 204 KB per refresh today (after every event and every 20 s); with the flag on: about 27 KB initial, about 1 KB per new or changed-elsewhere order, 0 for a status/hold/tick/waiter event (patched from the Realtime row, no read), about 27 KB per 60 s reconcile, History about 177 KB once, when opened. The Realtime event itself is about 1.6 KB (`old` and `new` rows, FULL replica identity) and is not something the client can shrink.

K0 leftover (`docs/perf/plans/realtime-insert-payload.json`, one order on e2e-live): with the subscription up 6.4 s (the server's "Subscribed to PostgreSQL" arrived 2,864 ms after `SUBSCRIBED`) the INSERT WAS delivered (539 ms after `place_order` returned), then 5 UPDATEs (accepted, a prep tick, preparing, ready, completed) all arrived. INSERT `new` has the same 25 keys as UPDATE and `old` is empty. Timestamps in the row and in `kitchen_orders` have the same shape (`YYYY-MM-DDTHH:MM:SS.ffffff+00:00`). The earlier loss of the first two events was not reproduced here (the wait for the server message was respected); it stays a reason to keep the reconcile on the server message.

## Not verified / next steps

- Not run (lead's instruction): any build, `kds.spec.ts`, `live-smoke.spec.ts`, `live-orders.spec.ts`. Run after integration with `NEXT_PUBLIC_RM_KDS_INCREMENTAL=1`: `kds.spec.ts` uses the DEMO (mock) kitchen, so it checks K3 only; `live-smoke.spec.ts` ("a guest order reaches the kitchen by itself", "a second order appears live") is the real check of the incremental path; open History on a live kitchen once and look at the loader and the list.
- The incremental client has no browser test of its own yet (only the pure reducer is unit tested, 33 tests). Flag stays OFF.
