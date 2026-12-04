# 03 — Phased Execution Roadmap & Objective Verification Plan

> Note (2026-12-05): the public `/design-system` pages (`/design-system`, `/design-system/embed`, `/design-system/showcase-app`) were removed. The component library under `src/design-system` stays; wherever this document points at that route, read it as history.

**Status:** Pre-Implementation Review Gate (`R5` Deliverable)  
**Target Workspace:** `C:\Users\MILAN\teamwork_projects\restaurant_management`  
**Audited Baseline Commit:** `fb9c87accaee9fa0801a8d4988eb3a5b185282b3` (`main`)  
**Remote Supabase Target:** `kmqdezdtwlzwziajcpyg` (`Restaurant_Managment`, `ap-south-1`, Postgres `17.6.1.063`)  
**Reconciled Against:** `docs/00-codebase-audit.md`, `docs/01-design-system.md`, and `docs/02-architecture-and-rls.md`  
**Scope Status:** Planning & Roadmap only under **R6 Review Gate** — zero modifications to `src/`, `public/`, root config files, `README.md`, `stitch_*`, or remote Supabase state.

---

## Executive Summary

This roadmap sequences the transition from the audited single-brand Next.js `14.0.0` prototype (`fb9c87ac`) to a multi-tenant, multi-script (`en`, `hi`, `gu`), WCAG 2.2 AA–compliant Restaurant Management MVP across **three gated implementation phases** preceded by a **mandatory R6 User Review Gate**:

1. **Pre-Implementation R6 Review Gate:** Explicit user sign-off on `docs/00`–`docs/03`, `.agents/rules/graphify.md`, `.env` secret hygiene, and the synced `graphify-out/` knowledge graph before any application or schema code is edited.
2. **Phase 1 — Design System Implementation & `/design-system` Verification:** Establishes the Enterprise M3 token layer (`--md-sys-color-*` + `--md-sys-color-*-rgb` channels), runtime HCT branding (`@material/material-color-utilities`), `:where(:root, :lang(en))` / `:where(:lang(hi))` / `:where(:lang(gu))` typography, `44px+` primitives + restaurant domain components, and a live `/design-system` verification route tested across `375px` / `768px` / `1280px+` / `1440px` × `en` / `hi` / `gu` × 4 theme modes.
3. **Phase 2 — UI Replacement Across Guest QR Portal, KDS & Admin Shell:** Replaces the legacy `#f2930d` / `max-w-md` customer screens, decomposes the 723-line `/kitchen` monolith using atomic `m3-*` breakpoint migration, and builds the `/admin/*` UI shell against typed service contracts before live database cutover.
4. **Phase 3 — Supabase Integration, Migrations, Storage, RLS & Realtime:** Connects Supabase MCP to `kmqdezdtwlzwziajcpyg`, reconciles pre-existing `pg_policies`, applies idempotent SQL migrations, deploys Security-Definer RPCs (`resolve_restaurant_entry`, `place_order_idempotent`, `request_waiter_call`, `get_order_status`), configures `restaurant-logos` / `dish-images` Storage buckets, separates `@supabase/ssr` staff auth from `anon` customer sessions, and activates tenant-filtered Realtime + Broadcast tracking.

Every phase closes with **objective, non-subjective, automated pass/fail thresholds**—zero qualitative "looks good" sign-offs.

---

## 1. Pre-Implementation R6 Review Gate & Readiness Checklist

No code in `src/`, `public/`, `package.json`, `next.config.mjs`, `tailwind.config.ts`, `tsconfig.json`, or `supabase/migrations/` may be modified until the user reviews and explicitly approves all R1–R6 deliverables below.

### 1.1 R1–R6 Baseline Verification Gate

| Gate Item | Requirement | Verification Command / Artifact | Pass Condition |
|---|---|---|---|
| **G1 — Repo & Env Hygiene** | `R1` | `git log -n 1 --format="%H"`, `git status --ignored --short` | `HEAD == fb9c87accaee9fa0801a8d4988eb3a5b185282b3`; `.env` shows `!! .env`; zero tokens leaked in tracked files. |
| **G2 — Graphify & Rule** | `R1` | `graphify --version`, `.agents/rules/graphify.md`, `graphify-out/GRAPH_REPORT.md` | Graphify `0.9.122` installed; `always_on` rule covers code AST, `docs/`, and `supabase/migrations/*.sql`; `0` dangling/missing edges in `graph.json`. |
| **G3 — Foundation Docs** | `R2–R5` | `docs/00-codebase-audit.md`, `docs/01-design-system.md`, `docs/02-architecture-and-rls.md`, `docs/03-execution-roadmap.md` | All 4 documents reviewed and approved by user; cross-doc contracts (tokens, RPC names, routes, thresholds) reconciled. |
| **G4 — Zero Source Edits** | `R6` | `git diff -- src/ public/ package.json package-lock.json next.config.mjs tailwind.config.ts tsconfig.json postcss.config.js README.md stitch_*` | Command outputs empty diff and exits `0`. |
| **G5 — Read-Only Supabase** | `R1, R6` | Remote `GET /v1/projects/kmqdezdtwlzwziajcpyg/*` baseline | `0` migrations/buckets/functions/auth mutations applied remotely prior to Phase 3 approval. |

### 1.2 Phase Entry Decision Rule
- **Proceed to Phase 1** only after explicit user sign-off on G1–G5.
- **Proceed to Phase 2** only after every Phase 1 automated gate (Section 2.2) passes with `0` failures.
- **Proceed to Phase 3** only after every Phase 2 automated gate (Section 3.2) passes AND the user connects/authorizes Supabase MCP for `kmqdezdtwlzwziajcpyg`.

---

## 2. Phase 1 — Design System Implementation & `/design-system` Verification

**Goal:** Build the reusable Enterprise M3 three-layer Design System (`tokens.css` -> `tailwind.config.ts` -> `src/components/m3/*` + `src/components/restaurant/*`) and verify every token, contrast guardrail, multi-script typography rule, `44px+` touch target, and responsive grid on a live `/design-system` route—without altering existing `/r/[slug]/*` or `/kitchen` production flows yet.

### 2.1 Concrete Work Packages & Technical Guardrails

| ID | Work Package | Target Files | Technical Requirements & Guardrails (from `docs/01` & M2 Review) |
|---|---|---|---|
| **P1.1** | **Dependencies, HCT API Check & Test Tooling** | `package.json`, `package-lock.json`, `playwright.config.ts` | 1. Install `@material/material-color-utilities`. **Mandatory API Check:** Before authoring the theme generator, inspect `node_modules/@material/material-color-utilities/` type definitions (`DynamicSchemeOptions`) to verify whether the installed version requires `sourceColorHct: Hct.fromInt(argb)` or `sourceColorArgb` (preventing runtime/TS mismatch).<br>2. Reconcile `FoodLoader` dependencies (`package.json:13` declares unused `lottie-react ^2.4.0` while `FoodLoader.tsx:4` imports undeclared `lottie-web`): migrate `FoodLoader` to declared `lottie-react` with a static reduced-motion fallback.<br>3. Install devDependencies `@playwright/test`, `@axe-core/playwright`, and Lighthouse CLI (`lighthouse` or `@lhci/cli`); add `typecheck`, `test:e2e`, `test:a11y`, and `test:lh` scripts to `package.json`. |
| **P1.2** | **Canonical CSS Tokens, RGB Channels & Tailwind M3 Config** | `src/styles/tokens.css`, `src/app/globals.css`, `tailwind.config.ts`, `src/lib/theme/hct-generator.ts` | 1. Implement all 49 `--md-sys-color-*` roles + brand-independent `success`, `warning`, `info`, `chart-1..8`, `--md-domain-diet-nonveg`, and invariant QR quiet-zone (`#000000`/`#FFFFFF`) tokens across `light`, `dark`, `light-high-contrast`, and `dark-high-contrast` scopes.<br>2. Emit companion space-separated `--md-sys-color-*-rgb` channel variables (`103 80 164`) for every color token so Tailwind opacity modifiers (`bg-primary/10`, `bg-scrim/45`, `border-outline/30`) resolve via `rgb(var(--md-sys-color-*-rgb) / <alpha-value>)`.<br>3. Implement runtime HCT generator (`SchemeTonalSpot` / `DynamicScheme` + WCAG 2.2 AA contrast stepping: `>= 4.5:1` text/containers, `>= 3.0:1` UI/outline/focus ring) with a subtle `"Auto-adjusted for WCAG AA (4.5:1)"` status flag.<br>4. Configure `tailwind.config.ts` with flat M3 color keys and explicit `m3-*` screen keys (`m3-compact: 0px`, `m3-medium: 600px`, `m3-expanded: 840px`, `m3-large: 1200px`, `m3-xlarge: 1600px`), keeping default `sm`/`md`/`lg` intact until `/kitchen` migrates in Phase 2.<br>5. Define `.md-state-layer`, `M3FocusRing` (`3px` thick, `2px` offset, `over` surface mapping), `.no-scrollbar`, `min-height: 100dvh; overflow-x: clip;`, fluid `Snackbar` width `max-width: min(344px, calc(100vw - 32px))`, and `@media (prefers-reduced-motion: reduce)` (`1ms` duration clamp). |
| **P1.3** | **Multi-Script Typography (`en`, `hi`, `gu`) & Specificity Safety** | `src/styles/typography.css`, `src/app/layout.tsx` *(fonts/CSS import only — preserve existing routes)*, `src/i18n/*` | 1. Load `Roboto` / `Roboto_Flex` (`--font-latin`), `Noto_Sans_Devanagari` (`--font-devanagari`), `Noto_Sans_Gujarati` (`--font-gujarati`), and `Roboto_Mono` (`--font-mono`, `tabular-nums`) via `next/font/google` (with `font-synthesis: none` and `display: 'swap'`), plus single `Material Symbols Rounded` icon stylesheet.<br>2. **Specificity Guardrail:** Declare base Latin font & tracking tokens inside `:where(:root, :lang(en))` (`(0,0,0)` specificity) alongside `:where(:lang(hi))` and `:where(:lang(gu))` (`(0,0,0)` specificity). Never use bare `:root` (`(0,1,0)` specificity), which would override `<html lang="hi|gu">` or nested `<section lang="en">` inside Indic views. Redeclare `--md-sys-typescale-font-plain: var(--md-ref-typeface-plain)` in every `:where(:lang(*))` block.<br>3. Implement all 15 M3 styles (`title-large` weight `400/500`), zero `letter-spacing: 0px` on `hi`/`gu`, expanded Indic line-heights (`1.30x` display, `>= 1.44x` headline/title-large, `>= 1.50x` body/label), `12px` floor on `label-small`, `>= 16px` on form inputs, `white-space: normal` non-clipping wrapping, and `Intl.NumberFormat('en-IN-u-nu-latn')` Western digits (`0–9`). |
| **P1.4** | **Reusable M3 Primitives & Responsive Scaffolds** | `src/components/m3/*`, `src/components/ui/FoodLoader.tsx` | Implement strict-TS accessible primitives (`44×44px` minimum / `48×48px` preferred hitboxes via box or `::after`, `>= 8px` spacing): `Button`, `IconButton`, `Card`, `Chip`, `Tabs`, `TextField`, `Select`, `Dialog`, `BottomSheet`, `SideSheet`, `EntAdaptiveNavigation` (Bottom Bar / `80px` Rail / `256px` Drawer), `M3DataTable` (`P1–P4` priority; collapses to `ListItem` cards at `375px`), `Snackbar` + `ToastManager`, `Skeleton`, `FileUploadDropzone`, `M3FocusRing`, and theme-tokenized `FoodLoader` (using `lottie-react` + reduced-motion fallback). |
| **P1.5** | **Restaurant MVP Domain Components** | `src/components/restaurant/*` | Build `MenuItemCard` (1/2/3-col variants, image placeholder, FSSAI non-color-only Veg/Non-Veg/Egg emblem + localized label, `44×44px` stepper), `StickyCartBar` + `OrderSummarySheet`, `CallWaiterControl` + `WaiterAlertBanner`, `OrderStatusStepper`, `TableQrCard` (invariant `#000000` on `#FFFFFF` quiet zone + `@media print`), `LanguageSwitcher`, and `BrandThemeCustomizer` + `BrandPreviewHeader`. |
| **P1.6** | **Live `/design-system` Route & Graphify Sync** | `src/app/design-system/page.tsx`, `tests/e2e/design-system.spec.ts`, `graphify-out/*` | 1. Build unauthenticated `/design-system` interactive showcase with live **Language Switcher** (`en`/`hi`/`gu`), **Theme Mode Switcher** (`light`/`dark`/`light-high-contrast`/`dark-high-contrast`), **Brand Seed Switcher** (`#6750A4`, `#D95D24`, `#FFD600`, `#C62828`, `#0B6E4F`), nested mixed-script `<section lang="en|hi|gu">` blocks, interactive sheets/dialogs/toasts, `M3DataTable`, and `TableQrCard`.<br>2. Run `graphify update .` (or `/graphify . --update` if docs change) after adding Phase 1 files. |

### 2.2 Objective Phase 1 Acceptance Criteria & Verifiable Thresholds

All checks below run via automated scripts (`npm run typecheck`, `npm run lint`, `npm run build`, Playwright + axe-core + Lighthouse) against `/design-system`:

| Check Category | Automated Command / Method | Objective Pass/Fail Threshold |
|---|---|---|
| **Static Type, Lint & Build** | `npx tsc --noEmit && npm run lint && npm run build` | Exit code **`0`**; `0` TypeScript errors, `0` ESLint errors, `0` Next.js build failures. |
| **Responsive Overflow & Clipping** | Playwright across `375×812`, `768×1024`, `1280×800`, `1440×900` × (`en`, `hi`, `gu`) × (`light`, `dark`, `light-high-contrast`, custom seeds) | `document.documentElement.scrollWidth <= window.innerWidth` (**`0`** horizontal overflow failures) AND **`0`** clipped interactive elements (`boundingBox` within viewport/scroll container bounds, including open `Snackbar` and chip strips). |
| **Multi-Script Rendering (`en`/`hi`/`gu`)** | Playwright after `await document.fonts.ready` across all 3 `<html lang>` modes + nested `<section lang>` specimens | - `fontFamily` resolves to `Roboto` / `Roboto Flex` (`en`), `Noto Sans Devanagari` (`hi`), `Noto Sans Gujarati` (`gu`).<br>- `letterSpacing === '0px'` (or `'normal'`) on **100%** of `:lang(hi)` and `:lang(gu)` text nodes.<br>- `lineHeight / fontSize >= 1.30` (display), `>= 1.44` (headline / title-large), `>= 1.50` (body / label / title-medium/small).<br>- `fontSize >= 12px` minimum on **100%** of Indic micro-labels (`label-small`).<br>- **`0`** truncated/clipped button, tab, or chip labels (`scrollHeight <= clientHeight + 2` and `scrollWidth <= clientWidth + 2`). |
| **Touch Target Floor (`44px+`)** | Playwright DOM geometry audit across **100%** of interactive controls on `/design-system` (`button`, `a`, `input`, `select`, `textarea`, `[role="button"]`, `[role="tab"]`, `[role="switch"]`) | Rendered bounding box (or `::after` hit target) satisfies **`width >= 44 && height >= 44`** for **100%** of controls, with **`>= 8px`** edge-to-edge separation on adjacent mobile controls. |
| **Contrast & Accessibility (`axe-core` + Runtime HCT)** | `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) + HCT contrast unit/E2E test across **`<= 5` representative seeds** (`#6750A4`, `#D95D24`, `#FFD600`, `#C62828`, `#A8E6CF`) | **`0`** critical and **`0`** serious `axe-core` violations; HCT token generator asserts **`>= 4.5:1`** on all `on-*` text pairs and **`>= 3.0:1`** on UI outlines/focus indicators across all 5 seeds × 4 modes; `TableQrCard` QR matrix remains `#000000` on `#FFFFFF` in dark mode. |
| **Lighthouse Audit** | Lighthouse CLI against built `/design-system` (mobile & desktop presets) | Accessibility **`>= 95`** (target `100`), Best Practices **`>= 90`**. |
| **Reduced Motion** | Playwright `page.emulateMedia({ reducedMotion: 'reduce' })` | CSS `transitionDuration` / `animationDuration` resolves to **`<= 1ms`** and `FoodLoader` Lottie animation does not loop. |

---

## 3. Phase 2 — UI Replacement Across Guest QR Portal, KDS & Admin Shell

**Goal:** Replace every legacy `#f2930d` / mobile-locked screen across the Customer QR Portal and KDS monolith, add missing root/error routes, and build the complete `/admin/*` UI shell using Phase 1 components and strict typed service contracts (`src/lib/services/*`) backed by deterministic mock/adapter data prior to Phase 3 live Supabase wiring.

### 3.1 Concrete Work Packages

| ID | Work Package | Target Files | Scope & Defects Resolved (from `docs/00` & `docs/01`) |
|---|---|---|---|
| **P2.1** | **App Shell, Root Landing & Branded `/not-found`** | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/not-found.tsx` | 1. Clean `src/app/layout.tsx`: update boilerplate metadata, remove forced `className="dark"`, remove duplicate icon `<link>`s, and remove global `<CartProvider>` wrapper (`docs/02` §1.3).<br>2. Add `src/app/page.tsx` (MVP portal directory + Staff/Admin/KDS entry) and `src/app/not-found.tsx` (branded recovery view for invalid slugs/tokens referenced by `r/[slug]/page.tsx:24`). |
| **P2.2** | **Guest QR Portal UI Replacement (`/r/[slug]/*`)** | `src/app/r/[slug]/layout.tsx`, `page.tsx`, `menu/page.tsx`, `cart/page.tsx`, `orders/page.tsx`, `success/page.tsx`, `customer/page.tsx`, `src/providers/RestaurantProvider.tsx`, `src/store/cart.store.tsx`, `src/lib/services/*` | 1. **Unauthenticated Menu-First Entry (`R4`):** `/r/[slug]` resolves restaurant & table/parcel and routes directly to `/r/[slug]/menu` without forcing the `/customer` PII wall (replace `/customer` with redirect or optional guest info inside checkout).<br>2. **Tenant-Scoped Providers:** Move `<RestaurantProvider>` and `<CartProvider slug={slug}>` into `/r/[slug]/layout.tsx` using `rm:v1:*:${slug}` keys; remove `r/[slug]/layout.tsx` global `signOut()` stub.<br>3. **Menu & Cart UX:** 1/2/3-col responsive grid (`375`/`768`/`1280+`), dish photography (`MenuItemCard`), Popular Selection carousel (`stitch_menu_screen.html`), real active category scroll/click indicator (`menu/page.tsx:142` fix), search + dietary filters + promo offer banners, `LanguageSwitcher` (`en`/`hi`/`gu`), `CallWaiterControl` (45s cooldown UI), parcel badge (`"Parcel"` instead of `"Table 0"`), `StickyCartBar` + `OrderSummarySheet` (`SideSheet` on `1280px+`), special instructions field, and transparent subtotal/discount/5% tax/total breakdown.<br>4. **Success & Orders UX:** Working `View Receipt` modal + print view (`success/page.tsx:207` fix), full 6-state `OrderStatusStepper` (`pending`/`accepted`/`preparing`/`ready`/`completed`/`cancelled`), clear `FoodLoader` error/null-restaurant states (`orders/page.tsx:74` fix), and remove `100dvh overflow-hidden`, `<div onClick>`, and `window.alert`. |
| **P2.3** | **KDS Monolith Decomposition (`/kitchen`)** | `src/app/kitchen/page.tsx`, `src/components/kds/*` | 1. Split the 723-line monolith into `KdsBoard`, `KdsTicketCard`, `KdsOrderDetailSheet`, `KdsHistoryAnalytics`, and `WaiterAlertBanner`.<br>2. **Atomic Breakpoint Migration:** Migrate all legacy `md:`/`lg:` layout utilities in `/kitchen` atomically to `m3-medium`/`m3-expanded`/`m3-large` grids (1-col `375px`, 2-col `768px`, 3–4 col Kanban `1280px+`).<br>3. Implement order search, `Accept` / `Preparing` / `Ready` / `Complete` / `Cancel` / `Hold` / `Print Ticket` actions, interactive prep checklist, real `special_instructions`, live `WaiterAlertBanner` alert queue + audio chime toggle, and corrected history pagination/CSV export UI (`avgPrepMins` wired to `updated_at`/`accepted_at`). |
| **P2.4** | **Admin Portal UI Shell (`/admin/*`)** | `src/app/admin/login/page.tsx`, `src/app/admin/layout.tsx`, `page.tsx`, `menu/page.tsx`, `offers/page.tsx`, `tables/page.tsx`, `staff/page.tsx`, `settings/page.tsx`, `src/components/admin/*` | Build responsive `EntAdaptiveNavigation` shell (`Bottom Bar` at `375px`, `80px Rail` at `768px`, `256px Drawer` at `1280px+`) across all Admin routes:<br>- `/admin`: KPI summary + recent orders (`M3DataTable`).<br>- `/admin/menu`: Category & dish CRUD with `en`/`hi`/`gu` translation tabs + `FileUploadDropzone` (`dish-images` preview/client WebP crop).<br>- `/admin/offers`: Promo code & automatic order/category/item offer builder.<br>- `/admin/tables`: Table & virtual Parcel management + `TableQrCard` grid, SVG/PNG download, print layout, and QR rotation modal.<br>- `/admin/staff`: `restaurant_users` role table (`owner`, `manager`, `kitchen`, `waiter`).<br>- `/admin/settings`: Restaurant profile, logo `FileUploadDropzone`, `BrandThemeCustomizer` with live WCAG AA preview, `enabled_languages`, `currency`, and `tax_rate_bps`. |
| **P2.5** | **Legacy Token Sweep & Graphify Sync** | `graphify-out/*` | Confirm zero legacy amber/broken CSS remnants (`grep` gate) and run `graphify update . --force` to update AST/file structure in `graphify-out/`. |

### 3.2 Objective Phase 2 Acceptance Criteria & Verifiable Thresholds

| Check Category | Automated Command / Method | Objective Pass/Fail Threshold |
|---|---|---|
| **Static Type, Lint & Build** | `npx tsc --noEmit && npm run lint && npm run build` | Exit code **`0`** across all new and replaced routes. |
| **Legacy Code & CSS Purge** | Repo-wide pattern scan on `src/` & `tailwind.config.ts` | **`0`** occurrences of `#f2930d`, `bg-surface-high`, `pulseSubtle`, `window.alert(`, undefined `.no-scrollbar` / `.scrollbar-hide` usages without CSS definitions, or clickable non-semantic `<div onClick>` controls. |
| **Full-App Playwright Matrix** | Playwright across **all routes** (`/`, `/not-found`, `/design-system`, `/r/[slug]`, `/r/[slug]/menu`, `/r/[slug]/cart`, `/r/[slug]/orders`, `/r/[slug]/success`, `/kitchen`, `/admin/login`, `/admin`, `/admin/menu`, `/admin/offers`, `/admin/tables`, `/admin/staff`, `/admin/settings`) × (`375×812`, `768×1024`, `1280×800`) × (`en`, `hi`, `gu`) | - `document.documentElement.scrollWidth <= window.innerWidth` (**`0`** overflow failures).<br>- **`0`** uncaught `pageerror` exceptions and **`0`** console `error` messages.<br>- **100%** of interactive controls satisfy **`>= 44×44px`** hit target.<br>- Multi-script typography (`Noto Sans Devanagari` / `Noto Sans Gujarati`, `letterSpacing === '0px'`, Indic line-height ratios, `>= 12px` floor, `0` clipped labels) passes on Customer Menu, Cart, Orders, KDS, and Admin screens.<br>- `FoodLoader` respects `prefers-reduced-motion: reduce`. |
| **Accessibility (`axe-core`)** | `@axe-core/playwright` across every route above (light & dark modes) | **`0`** critical and **`0`** serious WCAG 2.2 AA violations. |
| **Lighthouse Quality Thresholds** | Lighthouse CI (mobile & desktop presets) on Customer Menu (`/r/[slug]/menu`), Cart (`/r/[slug]/cart`), KDS (`/kitchen`), and Admin Dashboard (`/admin`) | - **Accessibility:** **`>= 95`** on both mobile and desktop.<br>- **Best Practices:** **`>= 90`**.<br>- **Performance (Proposed Verifiable Threshold):** **`>= 80`** mobile / **`>= 90`** desktop (with `CLS < 0.1` via `Skeleton` dimensions). |

---

## 4. Phase 3 — Supabase Integration, Migrations, Storage, RLS & Realtime

**Goal:** Connect Supabase MCP to `kmqdezdtwlzwziajcpyg`, materialize the database schema, Storage buckets, Security-Definer RPCs, and tenant-scoped RLS policies from `docs/02-architecture-and-rls.md`, swap Phase 2 typed adapters for live `@supabase/ssr` + `anon` + Realtime implementations, and verify end-to-end security, idempotency, latency, and E2E flows.

### 4.1 Concrete Work Packages (Ready for Supabase MCP)

| ID | Work Package | Target Artifacts | Scope & Security Contracts (from `docs/02-architecture-and-rls.md`) |
|---|---|---|---|
| **P3.1** | **MCP Audit & Declarative Idempotent Migrations** | `supabase/migrations/01_schema_extensions.sql`, `02_rls_policies.sql`, `03_security_rpcs.sql`, `04_storage_buckets.sql`, `05_realtime_publication.sql`, `src/types/database.types.ts` | 1. Inspect live `pg_policies`, `pg_indexes`, `pg_triggers`, `pg_publication_tables`, and existing rows on `kmqdezdtwlzwziajcpyg`; drop any legacy permissive policies (including any header-based `x-customer-mobile` policies).<br>2. Apply declarative idempotent DDL for enums (`staff_role`, `dietary_type`, `offer_discount_type`, `offer_scope`, `waiter_call_type`, `waiter_call_status`), `is_valid_i18n_map()`, `set_updated_at()`, table extensions (`restaurants`, `restaurant_users`, `tables`, `categories`, `menu_items`, `orders`, `order_items`), new tables (`offers`, `waiter_calls`), `uq_waiter_calls_active_pending`, and performance indexes.<br>3. Enable RLS on all 9 `public` tables and regenerate `src/types/database.types.ts`. |
| **P3.2** | **Auth Config, `.env.example` & `@supabase/ssr` Session Isolation** | `.env.example`, `src/lib/supabase/browser-staff.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, `src/lib/supabase/anon-portal.ts`, `src/middleware.ts`, `src/app/api/health/route.ts` | 1. Update Supabase Auth `site_url` and `uri_allow_list` (removing stale `https://finance-chatbot-ebon.vercel`), set `disable_signup: true` (admin/platform onboarding), and verify `mfa_totp_enroll_enabled: true`.<br>2. Add `.env.example` documenting `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` (never secrets).<br>3. Replace `src/lib/supabase/client.ts` (deleting `x-customer-mobile` header injection) and `r/[slug]/layout.tsx` auth-clearing side effect with separated `@supabase/ssr` staff clients (`supabase.auth.getUser()` server-verified + `src/middleware.ts` route protection on `/admin/:path*`, `/kitchen/:path*`) and non-persisting `anon-portal.ts` (`persistSession: false`). |
| **P3.3** | **Storage Buckets & Image Pipeline** | `next.config.mjs`, `src/lib/storage/upload.ts`, Admin menu/settings handlers | 1. Provision `restaurant-logos` (`public: true`, `2 MiB`, `png/jpeg/webp`) and `dish-images` (`public: true`, `5 MiB`, `png/jpeg/webp`) buckets; explicitly block `image/svg+xml`.<br>2. Apply `storage.objects` RLS scoping `INSERT`/`UPDATE`/`DELETE` to `{restaurant_id}/...` via `auth_has_restaurant_role(..., ARRAY['owner','manager'])`.<br>3. Add `kmqdezdtwlzwziajcpyg.supabase.co` (`/storage/v1/object/public/**`) to `next.config.mjs` `images.remotePatterns`.<br>4. Wire client WebP resize (`512×512` logos, `1200×900` dishes) + orphan object cleanup on replace/delete. |
| **P3.4** | **Security-Definer RPCs & Live Service Wiring** | `src/lib/services/*`, `src/app/r/[slug]/**`, `src/app/admin/**`, `src/app/kitchen/**` | 1. Deploy and wire `resolve_restaurant_entry`, `place_order_idempotent`, `request_waiter_call`, `get_order_status`, `get_orders_by_tokens`, `rotate_table_qr_token`, and `update_order_status_staff` (`SET search_path = public`).<br>2. Hydrate `/r/[slug]/layout.tsx` server-side (`initialRestaurant` + SSR HCT CSS variables to eliminate FOUC).<br>3. Store returned `{ orderId, trackingToken }` in `rm:v1:orders:${slug}` for scoped receipt/status access without exposing other guests' PII. |
| **P3.5** | **Tenant-Filtered Realtime & Broadcast Channels** | `src/hooks/useKitchenOrders.ts`, `src/hooks/useWaiterCalls.ts`, `src/hooks/useOrderTracking.ts` | 1. Wire `kds-orders:${restaurantId}` (`postgres_changes`, `filter: 'restaurant_id=eq.${restaurantId}'`, atomic `orders`+`order_items` transaction eliminates empty-items race) and `kds-waiter:${restaurantId}` (`postgres_changes` on `waiter_calls`).<br>2. Wire customer `order-track:${orderId}:${trackingToken}` (and optional `table-waiter:${tableId}:${qrToken}`) **Realtime Broadcast** channels, unsubscribing on terminal status/unmount to stay within the `200` concurrent user budget (`presence_enabled: false`).<br>3. Add `visibilitychange` + `CHANNEL_ERROR` catch-up refetch via `get_order_status` / tenant-filtered KDS fetch (eliminating 5s polling churn). |
| **P3.6** | **Full Graphify & Schema Graph Sync** | `graphify-out/*` | Run `/graphify . --update` (plus `graphify update . --force` and `graphify extract . --postgres <DSN>` or SQL-linked doc refresh) after migrations and live service wiring; run `diagnose_extraction` (`0` dangling/missing edges). |

### 4.2 Objective Phase 3 Acceptance Criteria & Verifiable Thresholds

| Check Category | Automated Verification Method | Objective Pass/Fail Threshold |
|---|---|---|
| **RLS & Multi-Tenant Isolation** | Automated integration/SQL suite (Vitest + Supabase clients / pgTAP) testing `anon`, `owner`, `manager`, `kitchen`, `waiter`, and cross-tenant (`Tenant A` vs `Tenant B`) | - **`0`** unauthorized direct `anon` `SELECT`/`INSERT`/`UPDATE`/`DELETE` calls succeed on `orders`, `order_items`, `waiter_calls`, `tables`, or `restaurant_users`.<br>- **`0`** cross-tenant reads/writes succeed (`Tenant A` staff querying/mutating `Tenant B` orders, menu items, tables, offers, waiter calls, or Storage prefixes).<br>- Role checks enforce: `kitchen`/`waiter` cannot mutate `restaurants`, `menu_items` pricing, `offers`, `tables`, or `restaurant_users`; `manager` cannot demote/remove `owner`; last active `owner` cannot be deactivated.<br>- Signing in to `/kitchen` or `/admin`, then navigating to `/r/[slug]/menu` in the same browser **preserves** the staff auth session (`0` clobbered cookies). |
| **Server Pricing, Tax & Idempotency** | Integration suite calling `place_order_idempotent` directly + tampered REST `INSERT` attempts | - **`0`** client-priced `orders` inserts accepted.<br>- Server ignores any client price/total tampering and computes exact `subtotal_amount`, active offer `discount_amount`, `tax_amount = ROUND((subtotal - discount) * tax_rate_bps / 10000, 2)`, and `total_amount`.<br>- Submitting the same `idempotency_key` `3×` concurrently or sequentially returns identical `order_id` + `tracking_token` (`replayed: true` on retries) with exactly **`1`** row in `orders` and matching `order_items`. |
| **Storage Security & Image Rendering** | Integration upload suite + Playwright image check | - Storage rejects `image/svg+xml`, `> 2 MiB` files on `restaurant-logos`, `> 5 MiB` files on `dish-images`, and cross-tenant folder paths.<br>- Valid WebP/PNG/JPEG uploads render cleanly via `next/image` (`naturalWidth > 0`, HTTP `200`, `0` `next/image` host errors). |
| **Realtime & Call Waiter SLA** | Playwright dual-context test (Customer context + KDS/Waiter context) + DB check | - End-to-end Realtime delivery latency **`<= 2000ms` (p95)** from `place_order_idempotent` / `request_waiter_call` commit to KDS/Waiter UI render.<br>- Rapid double/triple `Call Waiter` triggers on the same table create **`1`** active `pending` row (`uq_waiter_calls_active_pending` + 45s cooldown returns `throttled: true`).<br>- Customer status updates appear via Realtime Broadcast + catch-up with **`0`** 5s `setInterval` polling requests. |
| **Full E2E Regression, A11y & Graphify** | Full Playwright E2E suite across `375×812`, `768×1024`, `1280×800` + Lighthouse + Graphify diagnostics | - **100% pass** on complete flows: QR scan (`?t=<qr_token>`) -> unauthenticated menu browse -> `en`/`hi`/`gu` switch -> cart + promo + special instructions -> idempotent order -> `Call Waiter` -> KDS/Admin accept & status progression -> working receipt; Admin CRUD + logo/dish upload + theme/language update + QR rotation.<br>- Lighthouse Accessibility **`>= 95`**, `@axe-core/playwright` **`0`** critical/serious violations.<br>- `graphify.diagnostics.diagnose_extraction` reports **`0`** dangling/missing endpoint edges. |

---

## 5. Cross-Phase Risk Register & Canonical Verification Suite

### 5.1 Key Implementation Risks & Mitigations

| Risk | Likelihood | Impact | Concrete Mitigation |
|---|---|---|---|
| `@material/material-color-utilities` version API drift (`sourceColorHct` vs `sourceColorArgb`) | Medium | High (Build break in P1.2) | Inspect installed `node_modules/@material/material-color-utilities` `.d.ts` before implementing `hct-generator.ts`; cover with unit tests across 5 seed hexes. |
| `:root` CSS specificity `(0,1,0)` overriding `:where(:lang(hi\|gu))` `(0,0,0)` | High if overlooked | High (Broken Indic script in P1.3) | Always wrap default `:root` typography vars in `:where(:root, :lang(en))` and redeclare `--md-sys-typescale-font-plain` inside each `:where(:lang(*))` rule. |
| Pre-existing ad-hoc `pg_policies` on `kmqdezdtwlzwziajcpyg` conflicting with Phase 3 RLS | High | Critical (Security leak in P3.1) | Audit `pg_policies` via Supabase MCP first, drop all legacy permissive policies before creating Phase 3 policies, and run negative `anon`/cross-tenant tests. |
| `max_concurrent_users: 200` Realtime ceiling under high dine-in load | Medium | Medium | Never subscribe `anon` customers to `postgres_changes`; use scoped Broadcast channels and unsubscribe on terminal order status or unmount. |
| Tailwind `md:`/`lg:` collision with `m3-*` breakpoints on `/kitchen` | Medium | Medium | Keep default `sm`/`md`/`lg` keys in `tailwind.config.ts` during Phase 1; migrate `/kitchen` atomically to `m3-*` keys in Phase 2 (`P2.3`). |

### 5.2 Canonical Verification Command Sequence (Phases 1–3)

```bash
# Phase 1 & 2 Static + Build Gates
npx tsc --noEmit
npm run lint
npm run build

# Phase 1 Design System Matrix (375 / 768 / 1280 / 1440 x en / hi / gu x 4 modes + axe + reduced-motion)
npx playwright test tests/e2e/design-system.spec.ts

# Phase 2 & 3 Full Responsive, Multi-Script & E2E Suites
npx playwright test

# Lighthouse Accessibility & Performance Gates (built server running on :3000)
npx lhci autorun   # or per-route lighthouse CLI assertions >= 95 Accessibility

# Knowledge Graph Health Check (after every structural or docs/migration change)
graphify update .
graphify query "How do place_order_idempotent and RLS isolate tenants?"
```
