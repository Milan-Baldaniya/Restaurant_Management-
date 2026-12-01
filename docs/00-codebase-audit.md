# Codebase & Supabase Audit — `Restaurant_Management-` MVP Baseline

**Audit Date:** 2026-11-28  
**Target Workspace:** `C:\Users\MILAN\teamwork_projects\restaurant_management`  
**Audited Commit:** `fb9c87accaee9fa0801a8d4988eb3a5b185282b3` (`main` — `docs: add README`, `2026-08-30 14:01:31 +0530`)  
**Remote Supabase Project:** `kmqdezdtwlzwziajcpyg` (`Restaurant_Managment`, `ap-south-1`, Postgres `17.6.1.063`, strictly read-only `GET`-inspected)  
**Scope Status:** Read-only audit under R6 Review Gate (zero edits to `src/`, `public/`, config files, `stitch_*`, or remote Supabase state).

---

## 1. Executive Summary & Baseline Metadata

### 1.1 Baseline Identifiers
| Dimension | Verified Value |
|---|---|
| **Source Repository** | `https://github.com/Milan-Baldaniya/Restaurant_Management-.git` (`origin`) |
| **Branch & HEAD Commit** | `main` @ `fb9c87accaee9fa0801a8d4988eb3a5b185282b3` (`fb9c87ac`) |
| **Graphify Knowledge Graph** | `graphify-out/GRAPH_REPORT.md` — `139` nodes, `252` edges, `21` communities (`100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS`, `0` import cycles), built from commit `fb9c87ac` |
| **Graphify Project Rule** | `.agents/rules/graphify.md` (`trigger: always_on`, requires `graphify query` before raw searches and `graphify update .` on every structural change) |
| **Active Supabase Project** | Ref `kmqdezdtwlzwziajcpyg` · Name `Restaurant_Managment` · Region `ap-south-1` · Postgres `17.6.1.063` · PostgREST `14.1` |
| **Application File Footprint** | `19` source files in `src/`, `2` runtime files in `public/`, `12` design mockup files (`stitch_*`), `9` root config/docs files (`.gitignore`, `.gitattributes`, `next.config.mjs`, `package.json`, `package-lock.json`, `postcss.config.js`, `README.md`, `tailwind.config.ts`, `tsconfig.json`) |

### 1.2 Executive Verdict
The cloned repository is a **single-brand, mobile-oriented Next.js `14.0.0` App Router prototype** implementing a linear customer QR flow (`/r/[slug]` -> `/customer` -> `/menu` -> `/cart` -> `/success` / `/orders`) and a monolithic Kitchen Display System (`/kitchen`). While the Next.js 14 / TypeScript (`strict: true`) / Tailwind CSS / Supabase client foundation and audio/Lottie assets (`public/sounds/new-order.mp3`, `public/Spoon Loader.json`) provide a valid starting point, the codebase **cannot be shipped to production** as-is due to critical architectural, security, data-integrity, and UX gaps against requirements R2–R5:

1. **Broken Order Integrity & Client-Trusted Pricing:** `src/app/r/[slug]/cart/page.tsx:61-88` submits client-computed prices, writes `totalPrice` to `orders.total_amount` (`line 67`) while displaying a 5% tax-inclusive total (`totalPrice * 1.05`, `lines 238, 263`), executes a non-atomic two-step client `INSERT` (`orders` then `order_items`), and omits an `idempotency_key`.
2. **Broken Multi-Tenant Isolation & Auth Collisions:** `src/app/r/[slug]/layout.tsx:14-22` runs `supabase.auth.signOut()` globally on mount (destroying any `/kitchen` session in the same browser origin), `RestaurantProvider` (`src/providers/RestaurantProvider.tsx:25`) and `CartProvider` (`src/store/cart.store.tsx:30`) use un-scoped `sessionStorage` keys across tenants, `src/lib/supabase/client.ts:28-36` passes a trivially spoofable `x-customer-mobile` header, and `useKitchenOrders.ts:49-53, 68-76` + `kitchen/page.tsx:65-70` query and subscribe to `orders` with **zero `restaurant_id` filters**.
3. **Entire Missing MVP Tiers (R3–R5):** There is **no Admin Portal (`/admin`)**, **no Table QR generation**, **no Call Waiter real-time alert system**, **no unauthenticated QR menu browse** (blocked by `/customer`), **no multi-script `en`/`hi`/`gu` i18n**, **no per-restaurant WCAG-safe custom branding** (hardcoded `#f2930d` dark glassmorphism), **no Supabase Storage image rendering**, **no responsive tablet/desktop layouts** (with sub-44px controls throughout), and **no automated test/Playwright/Lighthouse tooling**.

---

## 2. Current Technology Stack & Configuration Audit

### 2.1 `package.json` (`32` lines) vs. `package-lock.json` (`212,440` bytes; `408` entries)
Package metadata identifies the project as `"supabase-starter"` v`0.1.0` (`package.json:2-4`, `private: true`).

| Package / Script | Declared (`package.json`) | Resolved (`package-lock.json`) | Usage & Audit Findings |
|---|---|---|---|
| `next` | `14.0.0` (`line 14`) | `14.0.0` | App Router in `src/app/`. Missing `src/app/page.tsx`, `src/app/not-found.tsx`, `src/middleware.ts`, and `src/app/api/**`. |
| `react` / `react-dom` | `^18` (`lines 15-16`) | `18.3.1` | All 11 `src/app/` routes except `layout.tsx` and `loading.tsx` are `'use client'` SPAs. |
| `@supabase/supabase-js` | `^2.39.0` (`line 12`) | `2.96.0` | Used exclusively in the browser (`src/lib/supabase/client.ts`). Wide caret resolved to `2.96.0`. |
| `lottie-react` | `^2.4.0` (`line 13`) | `2.4.0` | **Unused dependency.** Zero imports across `src/`. |
| `lottie-web` | *Not declared* | `5.13.0` (transitive) | **Implicit dependency bug:** `src/components/ui/FoodLoader.tsx:4` imports `lottie-web` directly instead of declared `lottie-react` or declaring `lottie-web`. |
| `tailwindcss` | `~3.4.17` (`line 28`) | `3.4.19` | Configured in `tailwind.config.ts` (`85` lines). |
| `@tailwindcss/forms` | `^0.5.11` (`line 20`) | `0.5.11` | Used for `form-input` styling in `customer/page.tsx:115,132`. |
| `@tailwindcss/container-queries` | `^0.1.1` (`line 19`) | `0.1.1` | Used via `@container` in `customer/page.tsx:75`. |
| `tailwindcss-animate` | `^1.0.7` (`line 29`) | `1.0.7` | Used for `animate-in fade-in slide-in-from-*` in `customer/page.tsx:98,106,123,145`. |
| `postcss` / `autoprefixer` | `~8.4.49` / `~10.4.20` (`lines 24,27`) | `8.4.49` / `10.4.27` | Wired cleanly in `postcss.config.js:1-6`. |
| `typescript` | `^5` (`line 30`) | `5.9.3` | Paired with `@types/node` (`^20`), `@types/react` (`^18`), `@types/react-dom` (`^18`). |
| `eslint` / `eslint-config-next` | `^8` / `14.0.0` (`lines 25-26`) | `8.57.1` / `14.0.0` | `npm run lint` (`package.json:9`). No `.eslintrc.*` override file exists at root. |
| **Scripts (`lines 5-10`)** | `dev`, `build`, `start`, `lint` | — | **Missing:** `typecheck`, `test`, `test:e2e`, `a11y`, `lighthouse` scripts. |

**Missing Production MVP Dependencies:**
- `@supabase/ssr`: Required for cookie-backed server/middleware auth and separating Admin/Staff sessions from Customer QR sessions.
- i18n runtime / typed bundle loader (custom typed `en`/`hi`/`gu` dictionary + locale context, or `next-intl`).
- QR code generator (`qrcode` or SVG QR library) for Admin table QR generation & print/PNG/SVG export.
- Verification tooling (`@playwright/test`, `@axe-core/playwright`, Lighthouse CI) required by R5.

### 2.2 `next.config.mjs` (`21` lines)
- Defines `images.remotePatterns` (`lines 3-18`) permitting **only** `lh3.googleusercontent.com` (`lines 5-10`) and `res.cloudinary.com` (`lines 11-16`).
- **Gap:** Does not allow `kmqdezdtwlzwziajcpyg.supabase.co` (or `*.supabase.co`), which will cause `next/image` runtime errors once restaurant logos and dish photos are served from Supabase Storage.

### 2.3 `tailwind.config.ts` (`85` lines)
- `content` (`lines 4-8`): `./src/pages/**/*.{js,ts,jsx,tsx,mdx}`, `./src/components/**/*.{js,ts,jsx,tsx,mdx}`, `./src/app/**/*.{js,ts,jsx,tsx,mdx}`.
- `darkMode: "class"` (`line 9`), paired with hardcoded `<html lang="en" className="dark">` in `src/app/layout.tsx:16`.
- **Hardcoded Brand Palette (`lines 12-18`):** `primary: "#f2930d"`, `background-light: "#f8f7f5"`, `background-dark: "#120e0a"`, `glass-white: "rgba(255, 255, 255, 0.05)"`, `glass-border: "rgba(255, 255, 255, 0.1)"`. None of these tokens read CSS custom properties (`var(--md-sys-color-*)`), blocking per-restaurant branding (R3).
- **Typography (`line 20`):** `fontFamily.display: ["Work Sans", "sans-serif"]`. Lacks Devanagari (`Noto Sans Devanagari`) and Gujarati (`Noto Sans Gujarati`) font stacks.
- **Broken Animation Keyframe (`lines 45, 47-75`):** `animation['pulse-subtle']` (`line 45`) references `pulseSubtle`, which is **omitted** from `keyframes` (`lines 47-75`). `OrderCard` in `src/app/kitchen/page.tsx:657` applies `animate-pulse-subtle` for critical (`>=30m`) pending orders, which silently fails to animate.
- **Hardcoded Keyframe Color (`lines 56-59`):** `glowPulse` hardcodes `#f2930d` in `drop-shadow`.

### 2.4 `tsconfig.json` (`40` lines), `postcss.config.js` (`6` lines), `README.md` (`46` lines), `.gitignore` (`43` lines)
- `tsconfig.json`: `strict: true` (`line 10`), `moduleResolution: "bundler"` (`line 14`), `jsx: "preserve"` (`line 17`), `@/* -> ./src/*` (`lines 25-28`). Solid baseline.
- `postcss.config.js`: Standard `tailwindcss` + `autoprefixer` (`lines 1-6`).
- `README.md`: Line `38` instructs `cp .env.example .env.local # add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY`, yet **`.env.example` does not exist** in the repository. Line `29` also inaccurately cites `lottie-react` as the motion library while `FoodLoader.tsx:4` uses `lottie-web`.
- `.gitignore`: Updated during M1 (`lines 26-34`) to exclude `.env`, `.env.*` (`!.env.example`), `.env*.local`, and transient `graphify-out/.graphify_*` / `.needs_update` files.

### 2.5 `public/` Assets (`2` files)
- `public/Spoon Loader.json` (`6,963` bytes): Lottie `v4.8.0` JSON (`30 fps`, `0–80` frames, `1080×1080`, `3` layers). Reusable inside the redesigned loading indicator.
- `public/sounds/new-order.mp3` (`99,840` bytes): Audio alert played by `useKitchenOrders.ts:34-36, 80-90` on incoming KDS orders. Reusable for KDS and "Call Waiter" alerts.

---

## 3. Complete Route, Component, Hook, Store & Provider Inventory (`19` Files in `src/`)

### 3.1 Absent MVP Routes & Framework Entrypoints
Before listing existing files, note that the following core Next.js routes/files **do not exist** in `src/`:
- `src/app/page.tsx` — Root `/` returns a Next.js 404.
- `src/app/not-found.tsx` — `src/app/r/[slug]/page.tsx:24` explicitly calls `router.replace('/not-found')`, routing invalid/inactive slugs to a 404 fallback without a branded recovery view.
- `src/app/design-system/page.tsx` — Required by R5 Phase 1 as a live preview route across 375px/768px/1280px+ and `en`/`hi`/`gu`.
- `src/app/admin/**` — Entire Admin Portal is absent (0 files).
- `src/app/api/**` — Zero server Route Handlers exist.
- `src/middleware.ts` — Zero auth/locale/session middleware exists.

### 3.2 App Shell & Global CSS (`2` files)

| File | Lines | Exports | Responsibilities | Verified Defects & MVP Gaps |
|---|---|---|---|---|
| `src/app/layout.tsx` | 29 | `metadata`, `RootLayout` | Loads `Work Sans` and `Material Symbols Outlined` via Google Fonts `<link>`, wraps entire app in `<CartProvider>` (`lines 23-25`). | (1) Boilerplate `metadata.title: 'Supabase Connection Test'` & `'Minimal starter for Supabase'` (`lines 6-7`); (2) Hardcoded `<html lang="en" className="dark">` (`line 16`); (3) Duplicate `Material Symbols Outlined` `<link>` tags (`lines 19-20`) with HTML `&amp;` entities; (4) No `Noto Sans Devanagari` (`hi`) or `Noto Sans Gujarati` (`gu`) fonts; (5) Wraps `/kitchen` (and future `/admin`) unnecessarily in customer `<CartProvider>`. |
| `src/app/globals.css` | 185 | N/A | Tailwind directives (`lines 1-3`), `body` base (`lines 5-9`), glass/3D utilities (`lines 11-138`), and `.kds-*` styles (`lines 140-185`). | (1) Hardcodes `rgba(242, 147, 13, ...)` (`#f2930d`) across 15+ rules (`lines 20,25,61,63,78,81,94,106,113,131,145,159,163-165,171,178,183`); (2) Fails to define `.no-scrollbar` (used in `menu/page.tsx:138`) and `.scrollbar-hide` (used in `kitchen/page.tsx:393,417`); (3) Infinite 3D animations (`rotate3d`, `pulse-gold`) lack `@media (prefers-reduced-motion: reduce)`. |

### 3.3 Customer QR Portal Routes (`src/app/r/[slug]/...` — `8` files)

| File | Lines | Exports | Responsibilities | Verified Defects & MVP Gaps |
|---|---|---|---|---|
| `src/app/r/[slug]/layout.tsx` | 34 | `Layout` | Listens to `supabase.auth.onAuthStateChange`; on `INITIAL_SESSION`, calls `await supabase.auth.signOut()` (`lines 14-22`), then renders `<RestaurantProvider>`. | (1) **Destructive Auth Collision:** Calling `signOut()` on the shared browser `localStorage` Supabase client wipes any logged-in `/kitchen` (or `/admin`) session in the same browser origin; (2) Returns `null` until `isReady` (`lines 29-31`), delaying first paint and blocking SSR. |
| `src/app/r/[slug]/loading.tsx` | 7 | `Loading` | Returns `null` (`line 6`) so page-level `<FoodLoader>` handles loading states. | Minimal placeholder; no skeleton/route-level suspense boundary. |
| `src/app/r/[slug]/page.tsx` | 78 | `Page` (with `EntryContent` in `<Suspense>`) | Fetches `restaurants(id,name,slug,logo_url,is_active)` by `slug` (`lines 17-21`), checks `is_active`, resolves `?table=parcel\|N` against `tables` (`lines 31-55`), stores `table_id` & `table_number` in `sessionStorage`, redirects to `/r/${slug}/customer` (`line 62`). | (1) Redirects to non-existent `/not-found` (`line 24`); (2) **Stale `table_id` / Spoofable Table Bug (`lines 45-53`):** On `tableError` or missing DB row, still writes `sessionStorage.setItem('table_number', parsedNumber.toString())` without removing a previous `table_id` or rejecting invalid tables; (3) **Forced Auth Gate (violates R4):** Redirects every QR scan to `/customer` phone/name gate instead of unauthenticated menu view; (4) Fetches `logo_url` (`line 19`) which is never rendered anywhere in customer UI; (5) Does not validate signed/unguessable `qr_token`. |
| `src/app/r/[slug]/customer/page.tsx` | 162 | `CustomerEntryPage` | Collects Full Name + Mobile Number, normalizes via `normalizeMobile()` (`line 48`), writes `customer_mobile` & `customer_name` to `sessionStorage`, redirects to `/menu` (`line 51`). | (1) **Mandatory PII Gate before Menu:** Blocks unauthenticated menu browsing; (2) Hardcoded Googleusercontent pizza photo (`line 81`), `'Pizza Palace'` fallback (`line 68`), US phone placeholder `+1 (555) 000-0000` (`line 133`); (3) Fixed `h-[100dvh] max-h-[100dvh] overflow-hidden` (`line 58`) risks clipping the form/CTA when virtual mobile keyboards open; (4) Non-accessible `<div onClick>` back button (`lines 61-66`) lacks `<button>`/keyboard semantics; (5) Direct reload without `restaurant` redirects to `/r/${slug}` (`lines 37-39`), losing `?table=` query params. |
| `src/app/r/[slug]/menu/page.tsx` | 314 | `MenuPage` | Checks `customer_mobile` session, fetches `categories(..., menu_items(...))` (`lines 56-71`), builds O(1) `cartMap` (`lines 90-96`), renders header, category tab bar, slide-out drawer, active cart preview, item list, and `<FloatingCartBar />`. | (1) **Parcel `Table 0` Bug (`lines 19, 124`):** Defaults `tableNumber` to `'5'` (`line 19`) and renders `Table {tableNumber}` (`line 124`), displaying **`Table 0`** when `table_number === '0'` (Parcel); (2) **Locked Category Indicator (`lines 142, 145`):** Active underline and primary text are hardcoded to `idx === 0`, never tracking scroll/click selection; (3) **No Dish Images (`lines 289-294`):** Renders single-letter initial boxes and never selects `menu_items.image_url`; (4) **Sub-44px Touch Targets:** Hamburger button `size-8` (`32px`, `line 129`), item steppers `h-7 w-7` (`28px`, `lines 274,281`), Add button `h-9` (`36px`, `line 265`), drawer close `text-2xl` without min-size (`lines 167-172`); (5) Undefined `no-scrollbar` class (`line 138`); (6) Hardcoded `₹`, English copy, mobile-only `max-w-2xl`; (7) Lacks search, dietary/veg tags, offers/discounts, language switcher, and "Call Waiter". |
| `src/app/r/[slug]/cart/page.tsx` | 272 | `CartPage` | Displays cart items with quantity steppers (`lines 146-159`), payment method selector (`upi` / `cash`, `lines 170-216`), price summary (`lines 220-242`), and `handlePlaceOrder` (`lines 46-100`). | (1) **5% Tax DB Mismatch (Critical):** UI displays `Taxes: totalPrice * 0.05` and `Total Amount: totalPrice * 1.05` (`lines 232, 238, 263`), but `orders.insert` writes raw `total_amount: totalPrice` (`line 67`) without tax; (2) **Client-Trusted Pricing:** Submits `total_amount` and item `price` directly from client cart state; (3) **Non-Atomic 2-Step Insert & Realtime Race:** Inserts `orders` (`lines 61-72`), then `order_items` (`lines 84-86`) in separate requests — fails leave orphan `orders` rows and trigger KDS Realtime before `order_items` exist; (4) **No `idempotency_key`:** Retries/double-taps create duplicate orders; (5) **Missing Special Instructions:** No kitchen note field; (6) Sub-44px steppers (`h-7 w-7`, `lines 148,155`), native `window.alert` (`lines 55,95`), mobile-only `max-w-md`. |
| `src/app/r/[slug]/success/page.tsx` | 219 | `SuccessPage` | Reads `?order=`, fetches `orders(id,status,total_amount,created_at)` (`lines 45-49`), polls every 5s (`line 82`), shows status bar + CTA buttons. | (1) **Dead "View Receipt" Button (`lines 207-210`):** Has no `onClick` handler; (2) **Duplicate Initial Fetch (`lines 43-59` & `85`):** Fires two concurrent `orders` queries on mount; (3) **Broken Error Styling (`lines 118-146`):** Uses inline `color: '#111827'` (`line 129`) without background override, rendering dark text on dark body; (4) **Coarse Progress Logic (`lines 184-192`):** Only distinguishes `completed` (`100%`) vs everything else (`33%`), ignoring `accepted`/`preparing`/`ready`/`cancelled`; (5) Uses 5s polling instead of Realtime/scoped RPC. |
| `src/app/r/[slug]/orders/page.tsx` | 414 | `OrdersPage` | Customer "My Orders" (`Active` / `Previous` tabs, `lines 334-352`) and "Order Status" 4-step tracking view (`lines 166-318`); polls every 5s (`lines 108-144`); lazy-loads `order_items` (`lines 146-158`). | (1) **Polling Interval Churn (`line 144`):** `useEffect` dependency array includes `[customerMobile, restaurant, activeOrders, pastOrders.length]`, tearing down and recreating `setInterval` on every poll state update; (2) **Infinite Loader Hang (`line 74`):** If visited directly when `restaurant` is null, `STEP 2` returns early without clearing `loading`, leaving `<FoodLoader>` stuck forever (unlike `cart`/`menu`/`customer` which redirect to `/r/${slug}`); (3) **Spoofable Identity:** Relies on `x-customer-mobile` header + client `customer_mobile` filter; (4) Uses 5s polling instead of Realtime; ignores `accepted`/`cancelled` statuses (`line 177`). |

### 3.4 Kitchen Display System (`src/app/kitchen/page.tsx` — `1` file)

| File | Lines | Exports | Responsibilities | Verified Defects & MVP Gaps |
|---|---|---|---|---|
| `src/app/kitchen/page.tsx` | 723 | `dynamic = 'force-dynamic'`, `KitchenPage`, internal memoized `OrderCard` (`lines 625-723`) | Single-file monolith containing 4 views: (1) Staff Login (`lines 214-273`); (2) Order Detail (`lines 275-378`); (3) Live Queue & Table Grid (`lines 380-472`); (4) History & Client Analytics (`lines 59-129, 474-620`). | (1) **No `restaurant_id` Filter or Staff Role Check:** History query (`lines 65-70`) selects all completed orders globally; `handleLogin` (`lines 131-136`) never verifies `restaurant_users` membership; (2) **Always-Null `avgPrepMins` (`lines 83-88`):** Computes `o.updated_at - o.created_at`, but `orders` table in remote DB has **no `updated_at` column**; (3) **Hardcoded Special Instructions (`line 325`) & Non-Interactive Checklist (`line 342`):** Displays static `"No special instructions provided..."` and `<label>` items without checkboxes; (4) **Mislabeled History Pagination (`lines 565, 588`):** Prints `Showing Math.min(historyOrders.length, 50) of N` while rendering all up to `100` rows; (5) **Missing KDS/Mockup Features:** No order search, no `Cancel`/`Hold`/`Print Ticket`, no `Waiter Calls` alert queue, no CSV export; (6) **CSS & A11y Bugs:** Uses undefined `scrollbar-hide` (`lines 393,417`), broken `animate-pulse-subtle` (`line 657`), hardcoded Googleusercontent login BG (`line 219`), clickable `<div>` (`lines 285,664`), `window.alert` (`lines 134,171`). |

### 3.5 Components, Hooks, Libs, Providers & Stores (`8` files)

| File | Lines | Exports | Responsibilities | Verified Defects & MVP Gaps |
|---|---|---|---|---|
| `src/components/cart/FloatingCartBar.tsx` | 43 | `FloatingCartBar` | Sticky bottom dock (`dock-3d`) displaying item count, `View Cart`, and subtotal. | Hardcoded `₹` and English strings; subtotal omits tax/offers; constrained to `max-w-2xl`. |
| `src/components/ui/FoodLoader.tsx` | 117 | `FoodLoader` | Full-screen or inline loader combining 3D orange SVG plate + `public/Spoon Loader.json` via `lottie-web`. | (1) Imports `lottie-web` directly (`line 4`, undeclared in `package.json`) while `lottie-react` is unused; (2) Hardcodes `#f2930d` SVG radial gradients (`lines 49-59`) instead of theme tokens; (3) Ignores `prefers-reduced-motion`. |
| `src/hooks/useKitchenOrders.ts` | 168 | `KitchenOrder`, `useKitchenOrders` | Fetches `orders` (`.neq('status', 'completed')`) with `order_items(*), tables(table_number)` (`lines 49-53`), subscribes to `postgres_changes` on `orders` (`lines 68-156`), plays `/sounds/new-order.mp3` on `INSERT` (`lines 80-90`). | (1) **Unscoped Multi-Tenant Queries & Realtime:** Zero `restaurant_id` filter on initial fetch (`lines 49-53`) and Realtime subscription (`lines 72-76`); (2) **Does Not Exclude `cancelled`:** Only filters `.neq('status', 'completed')` (`line 52`); (3) **Non-Atomic `INSERT` Race (`lines 96-100`):** Fires immediately on `orders` `INSERT`, racing `cart/page.tsx`'s second HTTP call for `order_items`, risking empty `order_items: []` on live tickets; (4) No `waiter_calls` subscription; no error/reconnect state exposure. |
| `src/lib/api/orders.ts` | 17 | `updateOrderStatus` | Updates `orders.status` (`'preparing' \| 'ready' \| 'completed'`) via `.eq('id', orderId)`. | Missing `'accepted'` and `'cancelled'` transitions; no `restaurant_id` predicate or transition validation. |
| `src/lib/supabase/client.ts` | 54 | `supabase` (lazy Proxy) | Lazily initializes browser `SupabaseClient` (`lines 13-41`); custom `fetch` injects `x-customer-mobile` from `sessionStorage` (`lines 28-36`). | **Critical Security/Auth Gap:** `x-customer-mobile` is trivially spoofable by any client/curl; lacks `@supabase/ssr` cookie clients for Server Components, Route Handlers, and Middleware; shares `localStorage` auth with `r/[slug]/layout.tsx` `signOut()`. |
| `src/lib/normalizeMobile.ts` | 3 | `normalizeMobile` | `mobile.replace(/\D/g, '').slice(-10)` | Strips country codes and accepts invalid/short numbers without validation; breaks E.164 international phone numbers. |
| `src/providers/RestaurantProvider.tsx` | 57 | `RestaurantProvider`, `useRestaurant` | React context storing `{ id, name, slug, logo_url }` in `sessionStorage("restaurant")`. | **Cross-Tenant Cache Leak:** Never verifies `stored.slug === urlSlug`; omits theme tokens, `enabled_languages`, `default_language`, currency, `tax_rate_bps`, `is_active`; returns `null` until `isLoaded` (`line 44`), blocking SSR/hydration. |
| `src/store/cart.store.tsx` | 143 | `CartItem`, `CartProvider`, `useCart` | React context storing `CartItem[]` (`id, name, price, quantity`) in `sessionStorage("cart")`. | **Cross-Tenant Cart Collision:** Single `"cart"` key shared across all `/r/[slug]` restaurants; contains dead commented-out `decrease` code (`lines 73-113`); lacks `image_url`, `notes`, localized names, variants, or restaurant currency metadata. |

---

## 4. Stitch Mockup (`stitch_*.html` & `stitch_screen.png`) Reconciliation

There are **12 `stitch_*` files** at the repository root (`11` `.html` files — including `1` empty `0`-byte file, `stitch_menu.html` — and `1` `.png` file, `stitch_screen.png`).

| Mockup File | Size | Lines | Screen / Title | `src/` Implementation | Features in Mockup Present vs. Omitted/Divergent in `src/` |
|---|---:|---:|---|---|---|
| `stitch_screen.png` | 91,636 B | — | Customer Entry visual (`Pizza Palace`, `Table 5`, `DIGITAL MENU`, Name + Mobile, `Start Ordering`) | `r/[slug]/customer/page.tsx` | `src/` reproduces layout closely and adds light/dark Tailwind classes + dynamic `Parcel` / `Table N` text. |
| `stitch_screen.html` | 6,504 B | 103 | `Pizza Palace - Order Now` | `r/[slug]/customer/page.tsx` | Matches `stitch_screen.png`. |
| `stitch_menu.html` | 0 B | 0 | *Empty file* | N/A | 0-byte empty placeholder. |
| `stitch_menu_screen.html` | 12,132 B | 205 | `Pizza Palace - Menu` | `r/[slug]/menu/page.tsx` (partial) | **Omitted in `src/`:** **Popular Selection** horizontal carousel (`line 102`) and all dish photography (`img` + 5 background images). `src/` substitutes letter initials. |
| `stitch_cart_screen.html` | 10,901 B | 206 | `3D Glass Checkout` | `r/[slug]/cart/page.tsx` | Mockup uses `$`; `src/` uses `₹` and introduces the 5% tax DB omission bug (`cart/page.tsx:67`). |
| `stitch_success_screen.html` | 7,204 B | 163 | `Order Success - Table 5` | `r/[slug]/success/page.tsx` (partial) | **Divergent/Omitted in `src/`:** Mockup shows circular order photo (`line 121`) + `Track Your Order` (`line 145`) + `View Receipt` (`line 152`); `src/` changed primary CTA to `Back to Menu` and left `View Receipt` dead without `onClick`. |
| `stitch_my_orders.html` | 8,431 B | 142 | `My Orders` | `r/[slug]/orders/page.tsx` (list, partial) | **Omitted in `src/`:** Order item thumbnails (`lines 67, 97`), `more_horiz` context action, and `Track Shipment` (`line 84`) wording. |
| `stitch_order_tracking.html` | 10,347 B | 203 | `Order Tracking - Table 5` | `r/[slug]/orders/page.tsx` (tracking, partial) | **Omitted in `src/`:** `Pay Now` action button (`line 176`) and item photos (`lines 129, 142`). |
| `stitch_kds_login.html` | 7,487 B | 134 | `KitchenSync` Staff Login | `kitchen/page.tsx:214-273` (partial) | **Omitted in `src/`:** Header `Support` button (`line 68`), `Remember me` checkbox, and footer copyright (`line 127`). |
| `stitch_kds_dashboard.html` | 17,690 B | 341 | `Artisan Kitchen KDS` | `kitchen/page.tsx:380-472` (partial) | **Omitted in `src/`:** `Search orders...` input (`line 63`), `settings` button, and per-card `Cancel` order action. |
| `stitch_kds_order_details.html` | 12,637 B | 216 | `ORDER #1024` Detail | `kitchen/page.tsx:275-378` (partial) | **Omitted in `src/`:** `PRINT TICKET` (`line 132`), `Hold Order` (`line 201`), `notifications` & `settings` icons, interactive prep checkboxes, and real `Special Instructions` (replaced by hardcoded `"No special instructions..."`). |
| `stitch_kds_history.html` | 16,490 B | 373 | `Kitchen Analytics` | `kitchen/page.tsx:474-620` (partial) | **Omitted in `src/`:** Revenue KPI card (`$2,840`, `line 122` — replaced with static `System Status: Online`), `Filter`, `Export` (`line 148`), table pagination, and row view icons. |

---

## 5. Supabase Integration & Remote Schema Audit

### 5.1 Codebase Supabase Usage (`10` Importing Files)
All Supabase access occurs client-side via the lazy browser proxy in `src/lib/supabase/client.ts`. Across the entire repository there are **0 `.rpc()` calls**, **0 `.storage` calls**, **0 Edge Function invocations**, **0 server/SSR Supabase clients**, and **0 references to `restaurant_users`**.

| Source File & Lines | Target / Channel | Operation | Columns Read / Written | Filters, Options & Security Notes |
|---|---|---|---|---|
| `src/lib/supabase/client.ts:13-54` | Browser Client | Init + `fetch` wrapper | Reads `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Injects `x-customer-mobile` header from `sessionStorage` at request time (`lines 28-36`) — trivially spoofable. |
| `src/app/r/[slug]/layout.tsx:14-22` | Auth | `onAuthStateChange` + `signOut()` | Clears browser auth session | Runs on `INITIAL_SESSION`, wiping any `/kitchen` JWT in the same browser. |
| `src/app/r/[slug]/page.tsx:17-21` | `restaurants` | `SELECT .single()` | `id, name, slug, logo_url, is_active` | `.eq('slug', slug)` |
| `src/app/r/[slug]/page.tsx:36-41` | `tables` | `SELECT .single()` | `id` | `.eq('restaurant_id', data.id).eq('table_number', parsedNumber)` (`parcel` -> `0`) |
| `src/app/r/[slug]/menu/page.tsx:56-71` | `categories`, `menu_items` | `SELECT` (nested join) | `categories(id,name,sort_order)`, `menu_items(id,name,description,price,is_available)` | `.eq('restaurant_id', restaurant.id).order('sort_order', { ascending: true })`; `image_url` omitted; `is_available` filtered client-side (`line 243`). |
| `src/app/r/[slug]/cart/page.tsx:61-72` | `orders` | `INSERT .select().single()` | `restaurant_id, customer_name, customer_mobile, total_amount, payment_method, table_id` | Client-supplied `totalPrice` (omits 5% UI tax); no `idempotency_key`. |
| `src/app/r/[slug]/cart/page.tsx:84-86` | `order_items` | `INSERT` | `order_id, menu_item_id, name, price, quantity` | Sequential second HTTP request after `orders` insert; client-supplied `price`. |
| `src/app/r/[slug]/success/page.tsx:45-49, 66-70` | `orders` | `SELECT .single()` | `id, status, total_amount, created_at` | `.eq('id', activeOrderId)` + `5000ms` polling; no `restaurant_id` filter. |
| `src/app/r/[slug]/orders/page.tsx:80-97, 112-135` | `orders` | `SELECT` (active & history) | `id, status, total_amount, created_at` | `.eq('restaurant_id', restaurant.id).eq('customer_mobile', customerMobile)` + `.neq`/`.eq('status', 'completed')` + `5000ms` polling. |
| `src/app/r/[slug]/orders/page.tsx:151-154` | `order_items` | `SELECT` | `name, quantity, price` | `.eq('order_id', orderId)` |
| `src/app/kitchen/page.tsx:52, 133, 139` | Auth | `getSession()`, `signInWithPassword()`, `signOut()` | Email/password login | No `restaurant_users` role/membership lookup after login. |
| `src/app/kitchen/page.tsx:65-70` | `orders`, `order_items`, `tables` | `SELECT` (history) | `*, order_items(*), tables(table_number)` | `.eq('status', 'completed').order('created_at', { ascending: false }).limit(100)` — **no `restaurant_id` filter**; `lines 83-86` read non-existent `o.updated_at`. |
| `src/hooks/useKitchenOrders.ts:49-53` | `orders`, `order_items`, `tables` | `SELECT` (active queue) | `*, order_items(*), tables(table_number)` | `.neq('status', 'completed').order('created_at', { ascending: false })` — **no `restaurant_id` filter**; does not exclude `cancelled`. |
| `src/hooks/useKitchenOrders.ts:68-156` | Realtime (`kitchen-orders-${Date.now()}`) | `postgres_changes` (`event: '*'`, `table: 'orders'`) | Refetches `*, order_items(*), tables(table_number)` on `INSERT`/`UPDATE` | **No `filter` (`restaurant_id=eq.*`)**; `INSERT` refetch races `cart/page.tsx` `order_items` insert. |
| `src/lib/api/orders.ts:4-9` | `orders` | `UPDATE .select().single()` | `{ status }` | `.eq('id', orderId)`; supports only `'preparing' \| 'ready' \| 'completed'`. |

### 5.2 Remote Supabase Project (`kmqdezdtwlzwziajcpyg`) Read-Only Metadata Inspection
Inspected strictly via Management API `GET` endpoints (zero SQL mutations, zero secret/key output):

1. **Database Schema (`GET /v1/projects/kmqdezdtwlzwziajcpyg/types/typescript`, PostgREST `14.1`):**
   - **7 `public` tables:**
     - `restaurants`: `id (string)`, `name (string)`, `slug (string)`, `logo_url (string | null)`, `is_active (boolean | null)`, `created_at (string | null)`.
     - `restaurant_users`: `id (string)`, `restaurant_id (string | null -> restaurants.id)`, `user_id (string | null)`, `role (string | null)`, `created_at (string | null)` — **unreferenced in `src/`**, nullable foreign keys, unconstrained `role` text.
     - `tables`: `id (string)`, `restaurant_id (string -> restaurants.id)`, `table_number (number)`, `is_active (boolean | null)`, `created_at (string | null)` — lacks `qr_token` and `label`.
     - `categories`: `id (string)`, `restaurant_id (string | null -> restaurants.id)`, `name (string)`, `sort_order (number | null)`, `created_at (string | null)`.
     - `menu_items`: `id (string)`, `restaurant_id (string | null -> restaurants.id)`, `category_id (string | null -> categories.id)`, `name (string)`, `description (string | null)`, `price (number)`, `image_url (string | null)`, `is_available (boolean | null)`, `created_at (string | null)` — `image_url` exists in DB but is never queried/rendered in `src/`.
     - `orders`: `id (string)`, `restaurant_id (string | null -> restaurants.id)`, `table_id (string | null -> tables.id)`, `customer_name (string | null)`, `customer_mobile (string | null)`, `status (order_status | null)`, `total_amount (number | null)`, `payment_method (string | null)`, `payment_status (string | null)`, `created_at (string | null)` — **missing `updated_at`, `idempotency_key`, `notes`, `tracking_token`, and tax/discount breakdown columns**.
     - `order_items`: `id (string)`, `order_id (string | null -> orders.id)`, `menu_item_id (string | null -> menu_items.id)`, `name (string | null)`, `price (number | null)`, `quantity (number | null)`.
   - **Enums:** `public.order_status` = `["pending", "accepted", "preparing", "ready", "completed", "cancelled"]`. (`accepted` and `cancelled` are unused in `src/`.)
   - **Views / RPCs / CompositeTypes:** `0` views, `0` functions/RPCs, `0` composite types.
2. **Migrations (`GET /database/migrations`):** `[]` (`0` tracked CLI migrations — schema was created ad-hoc).
3. **Storage (`GET /storage/buckets` & `/config/storage`):** `[]` (`0` buckets exist). Global `fileSizeLimit: 52428800` (50 MiB), `imageTransformation.enabled: false`, `s3Protocol.enabled: true`.
4. **Edge Functions (`GET /functions`):** `[]` (`0` functions deployed).
5. **Realtime (`GET /config/realtime`):** `private_only: null`, `max_concurrent_users: 200`, `max_events_per_second: 100`, `max_bytes_per_second: 100000`, `max_channels_per_client: 100`, `presence_enabled: false`, `suspend: false`.
6. **Auth (`GET /config/auth`):** `external_email_enabled: true`, `disable_signup: false`, `external_anonymous_users_enabled: false`, `jwt_exp: 3600`, `mailer_autoconfirm: false`, `password_min_length: 6`, `mfa_totp_enroll_enabled: true`. **Stale configuration:** `site_url: "https://finance-chatbot-ebon.vercel"` (unrelated project) and `uri_allow_list: ""`.
7. **Inspection Boundary Caveat:** Live `pg_policies`, `pg_indexes`, `pg_triggers`, `pg_publication_tables`, and table row counts require `POST /database/query` or MCP SQL execution, which were intentionally skipped to guarantee strict read-only `GET` hygiene. Target RLS policies in `docs/02-architecture-and-rls.md` must therefore be written idempotently and reconciled against live `pg_policies` once Supabase MCP is connected in Phase 3.

---

## 6. Keep / Replace / Refactor Matrix

| Area | Current Artifact(s) | Decision | Rationale & Target State |
|---|---|---|---|
| **Framework & Toolchain** | `package.json`, `tsconfig.json`, `postcss.config.js` | **Keep & Extend** | Next.js 14 App Router, React 18, `strict: true` TypeScript, Tailwind 3.4, and `@tailwindcss/*` plugins are solid. Add `@supabase/ssr`, `qrcode`, Playwright/axe, and `typecheck`/`test` scripts. |
| **Image Allowlist** | `next.config.mjs` | **Refactor** | Add `kmqdezdtwlzwziajcpyg.supabase.co` (`*.supabase.co`) to `images.remotePatterns` alongside existing hosts. |
| **Design Tokens & CSS** | `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx` | **Replace** | Remove hardcoded `#f2930d`/`#120e0a`, forced `dark`, duplicate font links, undefined `.no-scrollbar`/`.scrollbar-hide`/`pulseSubtle`, and boilerplate title. Replace with Enterprise M3 CSS custom properties (`docs/01-design-system.md`), per-restaurant WCAG-AA runtime theming, `Roboto` / `Roboto Flex` + `Noto Sans Devanagari` + `Noto Sans Gujarati` fonts, and `prefers-reduced-motion` support. |
| **Audio & Lottie Assets** | `public/sounds/new-order.mp3`, `public/Spoon Loader.json` | **Keep** | Assets are valid and lightweight. Refactor `FoodLoader.tsx` to use declared `lottie-react` (or declare `lottie-web`), theme tokens, and reduced-motion fallback. |
| **Supabase Client Layer** | `src/lib/supabase/client.ts`, `src/app/r/[slug]/layout.tsx` | **Replace** | Remove spoofable `x-customer-mobile` header and global `signOut()` side effect; split into browser client, `@supabase/ssr` server/middleware clients, and isolated guest table session tokens. |
| **State & Utilities** | `src/providers/RestaurantProvider.tsx`, `src/store/cart.store.tsx`, `src/lib/normalizeMobile.ts` | **Refactor** | Scope `sessionStorage` keys by `slug` (`restaurant:${slug}`, `cart:${slug}`), hydrate full theme/i18n/currency/tax config, remove dead commented code in `cart.store.tsx:73-113`, and upgrade `normalizeMobile` to E.164-safe validation. |
| **Customer QR Flow** | `src/app/r/[slug]/page.tsx`, `customer/page.tsx`, `menu/page.tsx`, `cart/page.tsx`, `success/page.tsx`, `orders/page.tsx`, `FloatingCartBar.tsx` | **Replace** | Replace mobile-only fixed-theme screens with responsive (`375px`/`768px`/`1280px+`), `44px+` touch-target, `en`/`hi`/`gu` UI: unauthenticated QR menu browse (`R4`), dish photos, search/offers, "Call Waiter", atomic idempotent RPC checkout (fixing the 5% tax DB mismatch), working receipt view, and Realtime/token-scoped tracking. |
| **Kitchen Display System** | `src/app/kitchen/page.tsx`, `src/hooks/useKitchenOrders.ts`, `src/lib/api/orders.ts` | **Refactor / Replace** | Split 723-line monolith into modular components; enforce `restaurant_id` scoping + `restaurant_users` membership verification; fix `orders.updated_at` analytics & `order_items` race; add `cancelled` status, order search, special instructions, and real-time "Call Waiter" alert queue. |
| **Admin Portal & Schema** | *(Absent in `src/`)* + `kmqdezdtwlzwziajcpyg` | **Build New** | Add `/admin` (authenticated owner/manager CRUD for menu, prices, offers, descriptions, theme, languages, profile/logo upload, and table QR generation) + full migrations, Storage buckets, RPCs, and RLS (`docs/02-architecture-and-rls.md`). |

---

## 7. Production MVP Gap Analysis (Mapped to R2–R5)

| Priority | MVP Requirement (R2–R5) | Current Gap in Repo + Remote Supabase | Target Deliverable Owner |
|---|---|---|---|
| **P0** | **Admin Portal & Table QR Generation** (R4, R5) | Zero `/admin` routes; `restaurant_users` unused in `src/`; `tables` lacks `qr_token`/`label`; no QR code library. | `docs/02-architecture-and-rls.md`, `docs/03-execution-roadmap.md` (Phase 3) |
| **P0** | **Admin vs. Customer RLS & Idempotent Ordering** (R4, R5) | `0` RPCs; `cart/page.tsx` runs client-priced 2-step inserts omitting 5% tax and `idempotency_key`; spoofable `x-customer-mobile`; `r/[slug]/layout.tsx` clobbers staff auth; KDS queries lack `restaurant_id` filters. | `docs/02-architecture-and-rls.md` (`place_order_idempotent` RPC + RLS), Phase 3 |
| **P0** | **Unauthenticated Table-Scoped QR Menu Browse** (R4) | `r/[slug]/page.tsx:62` forces `/customer` phone/name gate before browsing menu; `table_number` written to `sessionStorage` even when DB table lookup fails (`lines 45-53`). | `docs/02-architecture-and-rls.md`, Phase 2/3 |
| **P0** | **Real-Time "Call Waiter" Alerts** (R4, R5) | No `waiter_calls` table, no customer trigger button, no Realtime subscription, and no staff/KDS alert UI. | `docs/02-architecture-and-rls.md`, Phase 2/3 |
| **P1** | **Multi-Script i18n (`en` / `hi` / `gu`)** (R3, R4, R5) | Hardcoded `<html lang="en">`, English-only UI copy, `₹` hardcoded, no Devanagari/Gujarati fonts, and single-language `categories`/`menu_items` columns. | `docs/01-design-system.md`, `docs/02-architecture-and-rls.md`, Phases 1–3 |
| **P1** | **Per-Restaurant Custom Branding & WCAG-Safe Contrast** (R3, R5) | Hardcoded `#f2930d` / `#120e0a` across `tailwind.config.ts`, `globals.css`, `FoodLoader.tsx`, and all TSX files; no runtime HCT/WCAG-AA token engine or `restaurants` theme columns. | `docs/01-design-system.md`, `docs/02-architecture-and-rls.md`, Phases 1–2 |
| **P1** | **Responsive (`375px` / `768px` / `1280px+`) & `44px+` Touch Targets** (R3, R5) | Customer pages locked to `max-w-md` / `max-w-2xl`; sub-44px buttons (`size-8`, `h-7 w-7`, `h-9`); `100dvh overflow-hidden` clipping; clickable `<div>` elements; `window.alert`; broken `pulseSubtle` & light-on-dark error view. | `docs/01-design-system.md`, `docs/03-execution-roadmap.md` (Phases 1–2) |
| **P1** | **Supabase Storage Buckets (`restaurant-logos`, `dish-images`)** (R4) | `0` remote buckets; `menu_items.image_url` and `restaurants.logo_url` never rendered; `next.config.mjs` omits `kmqdezdtwlzwziajcpyg.supabase.co`. | `docs/02-architecture-and-rls.md`, Phase 3 |
| **P1** | **Customer Realtime Tracking & KDS Fixes** (R2, R4) | `orders/page.tsx` & `success/page.tsx` poll every 5s (with interval teardown churn); dead `View Receipt` button; missing `orders.updated_at` breaks KDS `avgPrepMins`; KDS `order_items` Realtime race; `offers` table absent. | `docs/02-architecture-and-rls.md`, Phase 3 |
| **P2** | **Missing Core Routes, Env Hygiene & Automated Verification** (R1, R5) | Missing `/`, `/not-found`, `/design-system`, `.env.example`, and `typecheck`/`test` scripts; stale Supabase Auth `site_url`; no Playwright overflow/multi-script/axe/Lighthouse suite. | `docs/03-execution-roadmap.md` (Phases 1–3) |
