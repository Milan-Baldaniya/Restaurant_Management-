# 02 — System Architecture, Supabase Data Model, i18n, Storage, Realtime & RLS Specification

> Note (2026-12-05): the public `/design-system` pages (`/design-system`, `/design-system/embed`, `/design-system/showcase-app`) were removed. The component library under `src/design-system` stays; wherever this document points at that route, read it as history.

**Status:** Technical Foundation Specification (Pre-Implementation Review Gate)  
**Target Workspace:** `C:\Users\MILAN\teamwork_projects\restaurant_management`  
**Remote Supabase Baseline:** `kmqdezdtwlzwziajcpyg` (`Restaurant_Managment`, `ap-south-1`, Postgres `17.6.1.063`, PostgREST `14.1`)  
**Reconciled Against:** `docs/00-codebase-audit.md` (`fb9c87ac`) & `docs/01-design-system.md`  
**Scope Status:** Design specification under R6 Review Gate (zero modifications to `src/`, `public/`, config files, or remote Supabase state).

---

## Executive Summary

The existing codebase (`fb9c87accaee9fa0801a8d4988eb3a5b185282b3`) is a single-brand, browser-only Next.js 14 prototype with **zero server-side Supabase clients**, **zero RPCs**, **zero Storage buckets**, **zero Admin routes**, **zero Waiter alerts**, **zero i18n**, and severe multi-tenant and order-integrity flaws:

1. `src/app/r/[slug]/layout.tsx:14-22` calls `supabase.auth.signOut()` on mount, destroying any logged-in `/kitchen` (or future `/admin`) staff session in the same browser.
2. `src/lib/supabase/client.ts:28-36` injects a trivially spoofable `x-customer-mobile` header from `sessionStorage`, while `src/providers/RestaurantProvider.tsx:25` and `src/store/cart.store.tsx:30` store un-scoped `"restaurant"` and `"cart"` keys across tenants.
3. `src/app/r/[slug]/cart/page.tsx:61-88` performs a non-atomic two-step client `INSERT` (`orders` then `order_items`), sends client-trusted prices, omits 5% tax from `orders.total_amount` (`line 67`) despite charging 5% in the UI (`lines 232, 238, 263`), and has no `idempotency_key`.
4. `src/hooks/useKitchenOrders.ts:49-53, 68-76` and `src/app/kitchen/page.tsx:65-70` query and subscribe to `orders` with zero `restaurant_id` filters, omit `cancelled` filtering, race `order_items` inserts, and fail `avgPrepMins` because remote `orders` lacks `updated_at`.
5. `src/app/r/[slug]/page.tsx:45-62` forces every QR scan through `/customer` (violating R4 unauthenticated menu browsing) and trusts `?table=N` even when the database lookup fails.

This document specifies the complete production MVP architecture resolving every defect while preserving backward compatibility with the 7 existing tables and `order_status` enum on `kmqdezdtwlzwziajcpyg`.

---

## 1. System & Multi-Tenant Architecture Overview

### 1.1 Target Next.js 14 App Router Topology

| Route / File | Rendering & Auth Tier | Primary Purpose & Tenant Isolation |
|---|---|---|
| `/` (`src/app/page.tsx`) | Public SSR / Static | Landing / portal directory & quick staff login entry (replaces current 404). |
| `/not-found` (`src/app/not-found.tsx`) | Public SSR | Branded recovery page for invalid/inactive `/r/[slug]` or invalid table QR tokens (`r/[slug]/page.tsx:24`). |
| `/design-system` (`src/app/design-system/page.tsx`) | Public CSR/SSR (Phase 1) | Interactive M3 specimen & automated Playwright verification route (`375px`/`768px`/`1280px+`, `en`/`hi`/`gu`). |
| `/r/[slug]` (`src/app/r/[slug]/page.tsx`) | Public SSR + Anonymous QR | **Unauthenticated entry:** validates `slug` + optional `?t=<qr_token>` (or parcel mode) via `resolve_restaurant_entry` RPC and redirects straight to `/r/[slug]/menu` (removing the mandatory `/customer` PII gate). |
| `/r/[slug]/menu` | Public SSR shell + CSR state | Unauthenticated table-scoped menu browse, search, dietary filters, offers, `LanguageSwitcher`, `CallWaiterControl`, and `StickyCartBar` / `OrderSummarySheet`. |
| `/r/[slug]/cart` | Public CSR | Cart review, optional guest name/mobile/instructions, promo offer code, transparent tax/discount breakdown, and atomic `place_order_idempotent` RPC checkout. |
| `/r/[slug]/success` & `/r/[slug]/orders` | Public CSR | Scoped order receipt (`View Receipt` fixed), active & past order list, and real-time `OrderStatusStepper` backed by `tracking_token` (no `x-customer-mobile` spoofing). |
| `/kitchen` (`src/app/kitchen/page.tsx`) | Authenticated Staff (`owner`, `manager`, `kitchen`, `waiter`) | Multi-tenant KDS live ticket queue (`Pending` / `Accepted` / `Preparing` / `Ready`), `WaiterAlertBanner`, order search/print/cancel, and history analytics (`orders.updated_at` fixed). |
| `/admin/*` (`src/app/admin/**`) | Authenticated Admin (`owner`, `manager`) | Full CRUD console: `/admin/login`, `/admin` (overview), `/admin/menu` (categories, items, `dish-images`), `/admin/offers`, `/admin/tables` (`TableQrCard` generation & token rotation), `/admin/staff` (`owner` role management), `/admin/settings` (profile, `restaurant-logos`, `BrandThemeCustomizer`, `enabled_languages`). |
| `/api/health` (`src/app/api/health/route.ts`) | Server Route Handler | Lightweight runtime health check (never exposes secrets). |

### 1.2 `@supabase/ssr` Client Separation & Session Isolation

To permanently eliminate `src/app/r/[slug]/layout.tsx:14-22` signing out staff sessions on customer routes—and to eliminate `x-customer-mobile` header spoofing in `src/lib/supabase/client.ts:28-36`—the application splits Supabase access into **four strictly separated clients**:

| Client Module | Library & Storage | Used By | Auth Context |
|---|---|---|---|
| `src/lib/supabase/browser-staff.ts` | `createBrowserClient` (`@supabase/ssr`) — HTTP cookies | `/admin/**`, `/kitchen` | Authenticated Staff JWT (`owner`, `manager`, `kitchen`, `waiter`). |
| `src/lib/supabase/server.ts` | `createServerClient` (`@supabase/ssr`) — Next.js `cookies()` | Server Components (`/admin/**`, `/kitchen`, `/r/[slug]/layout.tsx` SSR shell), Route Handlers | Reads/refreshes staff cookie session via `supabase.auth.getUser()` (never trusts unverified `getSession()` on server). |
| `src/lib/supabase/middleware.ts` + `src/middleware.ts` | `createServerClient` (`@supabase/ssr`) | Edge Middleware on `/admin/:path*`, `/kitchen/:path*` | Refreshes expiring JWT cookies and redirects unauthenticated requests to `/admin/login` (or `/kitchen` login view). **Does not run auth redirects on `/r/[slug]/*` or `/design-system`.** |
| `src/lib/supabase/anon-portal.ts` | `createClient` (`@supabase/supabase-js`) with `auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }` | `/r/[slug]/*` Customer QR Portal | Strictly `anon` role. Never reads `localStorage` or staff cookies, never calls `signOut()`, and never injects custom identity headers. |

### 1.3 Tenant-Scoped Client Storage & SSR Hydration

Fixing `src/providers/RestaurantProvider.tsx:25`, `src/store/cart.store.tsx:30`, and root `src/app/layout.tsx:23-25`:

1. **Remove `<CartProvider>` from `src/app/layout.tsx`:** Mount `<RestaurantProvider>` and `<CartProvider slug={slug}>` exclusively inside `src/app/r/[slug]/layout.tsx` so `/kitchen`, `/admin`, and `/design-system` do not hydrate customer cart state.
2. **SSR-Hydrated `RestaurantProvider`:** `src/app/r/[slug]/layout.tsx` (Server Component) fetches the active restaurant's public config (`id, name, slug, logo_url, currency, tax_rate_bps, theme_config, enabled_languages, default_language, name_i18n, description_i18n`) via the `anon` server helper, injects the WCAG-validated HCT `--md-sys-color-*` CSS variables server-side (preventing FOUC), and passes `initialRestaurant` as props—eliminating the `if (!isLoaded) return null` render block (`RestaurantProvider.tsx:44`).
3. **Slug-Partitioned Browser Keys:** All client storage keys **MUST** include the restaurant `slug` and schema version:
   - `rm:v1:cart:${slug}` — `CartItem[]` (`{ menuItemId, name, nameI18n, unitPrice, imageUrl, dietaryType, quantity, notes }`)
   - `rm:v1:table:${slug}` — `{ tableId, tableNumber, label, isParcelVirtual, qrToken }` (cleared/replaced whenever `?t=` changes; never trusted over server RPC validation)
   - `rm:v1:locale:${slug}` — `'en' | 'hi' | 'gu'`
   - `rm:v1:orders:${slug}` — `Array<{ orderId: string; trackingToken: string; createdAt: string }>` (capped to recent 25 orders in `localStorage` / `sessionStorage` for customer order history without exposing other diners' orders)

### 1.4 Remote Supabase Project Baseline & Phase 3 Auth Updates

- **Project Reference:** `kmqdezdtwlzwziajcpyg` (`Restaurant_Managment`, `ap-south-1`, Postgres `17.6.1.063`, PostgREST `14.1`).
- **Stale Auth Config Defect (`GET /v1/projects/kmqdezdtwlzwziajcpyg/config/auth`):** Currently `site_url` is `"https://finance-chatbot-ebon.vercel"` and `uri_allow_list` is `""`.
- **Mandatory Phase 3 Auth Updates:**
  1. Set `site_url` to the deployed production origin (e.g., `https://<restaurant-app-domain>`) and `uri_allow_list` to `http://localhost:3000/**,https://<restaurant-app-domain>/**`.
  2. Set `disable_signup: true` (or restrict owner/staff onboarding to Admin invite / Supabase Dashboard user provisioning + `restaurant_users` assignment) so arbitrary internet users cannot self-register via public Auth endpoints and assume staff status.
  3. Keep `external_anonymous_users_enabled: false` (Customer QR Portal operates cleanly via `anon` key + `qr_token` / `tracking_token` RPCs without polluting `auth.users`).
  4. Keep `mfa_totp_enroll_enabled: true` available for `owner` accounts.

---

## 2. Complete Supabase Relational Data Model (Schema & Migrations)

### 2.1 Reconciliation Principles (`kmqdezdtwlzwziajcpyg`)

- **Existing Remote Objects:** 7 `public` tables (`restaurants`, `restaurant_users`, `tables`, `categories`, `menu_items`, `orders`, `order_items`) and 1 enum (`public.order_status`: `'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled'`).
- **Monetary Precision (`numeric(10,2)` + `tax_rate_bps`):** Existing `menu_items.price`, `orders.total_amount`, and `order_items.price` store decimal currency values (`number` in PostgREST TS types). Rather than destructively rescaling existing rows to integer paise, all monetary columns standardize on `numeric(10,2) NOT NULL CHECK (... >= 0)` rounded via `ROUND(..., 2)` server-side, paired with integer `restaurants.tax_rate_bps` (`500` = `5.00%`).
- **Tracked Migrations (`GET /database/migrations` = `[]`):** Zero migrations are currently tracked remotely. Phase 3 initializes `supabase/migrations/` using idempotent baseline DDL (`IF NOT EXISTS` / `DO $$ ... END $$`) verified against the live remote database once Supabase MCP is connected.

### 2.2 Entity-Relationship Diagram

```text
auth.users (Supabase Auth)
   │ 1
   │
   ▼ *
restaurant_users (restaurant_id, user_id, role: staff_role, is_active)
   ▲ *
   │ 1
restaurants (id, slug, name, logo_url, currency, tax_rate_bps, theme_config, enabled_languages, default_language, name_i18n, ...)
   ├──< tables (id, restaurant_id, table_number, label, qr_token, is_parcel_virtual, is_active)
   │       ├──< orders (id, restaurant_id, table_id, status, idempotency_key, tracking_token, subtotal/discount/tax/total, offer_id, ...)
   │       └──< waiter_calls (id, restaurant_id, table_id, call_type, status, idempotency_key, handled_by -> auth.users)
   ├──< categories (id, restaurant_id, name, name_i18n, sort_order, is_active)
   │       └──< menu_items (id, restaurant_id, category_id, name, name_i18n, description_i18n, price, dietary_type, spice_level, image_url, is_available, sort_order)
   └──< offers (id, restaurant_id, code, title_i18n, discount_type, discount_value, scope, target_category_id, target_menu_item_id, starts_at, ends_at, is_active)

orders 1 ──< * order_items (id, order_id, menu_item_id, name, name_i18n, unit_price, quantity, line_total)
```

### 2.3 Enums, Helper Functions & `updated_at` Triggers

```sql
-- New domain enums (public.order_status already exists remotely)
DO $$ BEGIN
  CREATE TYPE public.staff_role AS ENUM ('owner', 'manager', 'kitchen', 'waiter');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.dietary_type AS ENUM ('veg', 'non_veg', 'egg', 'vegan');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.offer_discount_type AS ENUM ('percentage', 'flat');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.offer_scope AS ENUM ('order', 'category', 'item');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.waiter_call_type AS ENUM ('water', 'bill', 'assistance', 'cutlery');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.waiter_call_status AS ENUM ('pending', 'acknowledged', 'resolved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Strict i18n JSONB validator: {} or object with subset of ('en','hi','gu') and non-empty string values
CREATE OR REPLACE FUNCTION public.is_valid_i18n_map(p_val jsonb)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_val IS NOT NULL
    AND jsonb_typeof(p_val) = 'object'
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_each(p_val) AS kv(k, v)
      WHERE kv.k NOT IN ('en', 'hi', 'gu')
         OR jsonb_typeof(kv.v) <> 'string'
         OR length(btrim(kv.v #>> '{}')) = 0
    );
$$;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

### 2.4 Reconciled Table Specifications & Declarative DDL

#### 1. `public.restaurants` (Extended)

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Tenant primary key |
| `name` | `text NOT NULL` | Existing | Fallback restaurant name |
| `slug` | `text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')` | Existing + tightened | URL tenant key (`/r/[slug]`) |
| `logo_url` | `text` | Existing | Public URL in `restaurant-logos` bucket |
| `is_active` | `boolean NOT NULL DEFAULT true` | Existing + tightened | Suspends/activates portal |
| `description` | `text` | **New** | Fallback about/subtitle text |
| `phone` | `text` | **New** | Contact phone for receipts/support |
| `address` | `text` | **New** | Physical address for receipts |
| `currency` | `text NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$')` | **New** | ISO-4217 currency code (`Intl.NumberFormat`) |
| `tax_rate_bps` | `integer NOT NULL DEFAULT 500 CHECK (tax_rate_bps BETWEEN 0 AND 5000)` | **New** | Basis points (`500` = 5.00% GST), fixes `cart/page.tsx` mismatch |
| `brand_primary_hex` | `text NOT NULL DEFAULT '#6750A4' CHECK (brand_primary_hex ~ '^#[0-9A-Fa-f]{6}$')` | **New** | HCT source color (`docs/01-design-system.md` §3.2) |
| `brand_secondary_hex` | `text CHECK (brand_secondary_hex IS NULL OR brand_secondary_hex ~ '^#[0-9A-Fa-f]{6}$')` | **New** | Optional secondary seed override |
| `theme_mode` | `text NOT NULL DEFAULT 'light' CHECK (theme_mode IN ('light','dark','system'))` | **New** | Default portal theme mode |
| `theme_config` | `jsonb NOT NULL DEFAULT '{"brandPrimaryHex":"#6750A4","defaultMode":"light","allowCustomerModeToggle":true,"contrastMode":"standard"}'::jsonb` | **New** | Full `RestaurantThemeConfig` persisted for SSR injection |
| `enabled_languages` | `text[] NOT NULL DEFAULT ARRAY['en','hi','gu']::text[] CHECK (cardinality(enabled_languages) >= 1 AND enabled_languages <@ ARRAY['en','hi','gu']::text[])` | **New** | Allowed customer UI/menu languages |
| `default_language` | `text NOT NULL DEFAULT 'en' CHECK (default_language = ANY(enabled_languages))` | **New** | Tenant default locale |
| `name_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(name_i18n))` | **New** | Localized restaurant names |
| `description_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(description_i18n))` | **New** | Localized restaurant descriptions |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Existing + tightened | Creation timestamp |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | **New** | Auto-updated via `set_updated_at` trigger |

#### 2. `public.restaurant_users` (Tightened)

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Row ID |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` | Tightened (`NOT NULL`) | Tenant FK |
| `user_id` | `uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Tightened (`NOT NULL` + FK) | Auth user FK |
| `role` | `public.staff_role NOT NULL DEFAULT 'kitchen'` | Tightened (`text` -> `staff_role`) | `'owner' | 'manager' | 'kitchen' | 'waiter'` |
| `is_active` | `boolean NOT NULL DEFAULT true` | **New** | Immediate staff revocation without deleting history |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Existing | Creation timestamp |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | **New** | Trigger-maintained |
| **Constraint** | `UNIQUE (restaurant_id, user_id)` | **New** | One role assignment per user per restaurant |

#### 3. `public.tables` (Extended with Unguessable `qr_token` & Explicit Parcel)

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Table PK |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` | Existing | Tenant FK |
| `table_number` | `integer NOT NULL CHECK (table_number >= 0)` | Existing + check | Numeric sort/display key (`0` reserved for parcel if present) |
| `label` | `text NOT NULL DEFAULT ''` | **New** | Localized-friendly display label (e.g., `"Table 04"`, `"Patio 2"`, `"Parcel"`) |
| `qr_token` | `uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE` | **New** | Unguessable capability token embedded in QR URL (`/r/[slug]?t=<qr_token>`); rotatable by Admin |
| `is_parcel_virtual` | `boolean NOT NULL DEFAULT false` | **New** | Explicit parcel flag replacing `"Table 0"` UI bugs (`menu/page.tsx:19,124`) |
| `is_active` | `boolean NOT NULL DEFAULT true` | Existing + default | Enables/disables table without breaking past orders |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Existing | Creation timestamp |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | **New** | Trigger-maintained |
| **Constraints** | `UNIQUE (restaurant_id, table_number)` & `UNIQUE (restaurant_id) WHERE is_parcel_virtual = true` | **New** | Prevents duplicate table numbers and guarantees at most one virtual parcel row per restaurant |

#### 4. `public.categories` (Extended)

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Category PK |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` | Tightened (`NOT NULL`) | Tenant FK |
| `name` | `text NOT NULL` | Existing | Base fallback name |
| `name_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(name_i18n))` | **New** | `{"en":..., "hi":..., "gu":...}` |
| `sort_order` | `integer NOT NULL DEFAULT 0` | Existing + default | Menu tab display order |
| `is_active` | `boolean NOT NULL DEFAULT true` | **New** | Hide/archive whole categories |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Existing | Creation timestamp |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | **New** | Trigger-maintained |

#### 5. `public.menu_items` (Extended)

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Dish PK |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` | Tightened (`NOT NULL`) | Tenant FK |
| `category_id` | `uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT` | Tightened (`NOT NULL` + FK) | Category FK |
| `name` | `text NOT NULL` | Existing | Base fallback dish name |
| `description` | `text` | Existing | Base fallback dish description |
| `name_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(name_i18n))` | **New** | Localized dish titles |
| `description_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(description_i18n))` | **New** | Localized dish descriptions |
| `price` | `numeric(10,2) NOT NULL CHECK (price >= 0)` | Existing + check | Authoritative unit price (server-verified at checkout) |
| `dietary_type` | `public.dietary_type NOT NULL DEFAULT 'veg'` | **New** | `'veg' | 'non_veg' | 'egg' | 'vegan'` (non-color-only badge) |
| `spice_level` | `smallint NOT NULL DEFAULT 0 CHECK (spice_level BETWEEN 0 AND 3)` | **New** | `0` = none, `1` = mild, `2` = medium, `3` = spicy |
| `allergens` | `text[] NOT NULL DEFAULT ARRAY[]::text[]` | **New** | E.g. `['dairy', 'nuts', 'gluten']` |
| `image_url` | `text` | Existing (unused in `src/`) | Public URL in `dish-images` bucket |
| `is_available` | `boolean NOT NULL DEFAULT true` | Existing + default | In-stock / Sold Out toggle |
| `is_popular` | `boolean NOT NULL DEFAULT false` | **New** | Restores `stitch_menu_screen.html` Popular Selection carousel |
| `sort_order` | `integer NOT NULL DEFAULT 0` | **New** | Deterministic ordering within category |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Existing | Creation timestamp |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | **New** | Trigger-maintained |

#### 6. `public.offers` (New Table)

| Column | Type & Constraints | Purpose |
|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Offer PK |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` | Tenant FK |
| `code` | `text CHECK (code IS NULL OR char_length(btrim(code)) BETWEEN 2 AND 32)` | Optional promo code (`NULL` = automatic offer) |
| `title` / `description` | `text NOT NULL` / `text` | Base fallback offer copy |
| `title_i18n` / `description_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(...))` | Localized offer banners & badges |
| `discount_type` | `public.offer_discount_type NOT NULL` | `'percentage' | 'flat'` |
| `discount_value` | `numeric(10,2) NOT NULL CHECK (discount_value > 0)` | `%` (`<= 100`) or flat currency deduction |
| `scope` | `public.offer_scope NOT NULL DEFAULT 'order'` | `'order' | 'category' | 'item'` |
| `target_category_id` | `uuid REFERENCES public.categories(id) ON DELETE CASCADE` | Required iff `scope = 'category'` |
| `target_menu_item_id` | `uuid REFERENCES public.menu_items(id) ON DELETE CASCADE` | Required iff `scope = 'item'` |
| `min_order_amount` | `numeric(10,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0)` | Minimum subtotal threshold |
| `max_discount_amount` | `numeric(10,2) CHECK (max_discount_amount IS NULL OR max_discount_amount >= 0)` | Optional cap for percentage discounts |
| `starts_at` / `ends_at` | `timestamptz` / `timestamptz` | Active schedule window (`ends_at > starts_at`) |
| `is_active` | `boolean NOT NULL DEFAULT true` | Admin enable/pause switch |
| `created_at` / `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Timestamps + trigger |
| **Constraints** | `CHECK (discount_type <> 'percentage' OR discount_value <= 100)`, scope XOR check, `UNIQUE (restaurant_id, lower(code)) WHERE code IS NOT NULL` | Guarantees valid discount math and unique promo codes per tenant |

#### 7. `public.orders` & `public.order_items` (Extended & Hardened)

**`public.orders`:**

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Order PK |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT` | Tightened (`NOT NULL`) | Tenant FK |
| `table_id` | `uuid REFERENCES public.tables(id) ON DELETE SET NULL` | Existing | Dine-in or virtual parcel table FK |
| `is_parcel` | `boolean NOT NULL DEFAULT false` | **New** | Explicit parcel flag |
| `order_code` | `text NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))` | **New** | Short human-readable ticket code for KDS/receipts |
| `customer_name` | `text` | Existing | Optional guest display name (`'Guest'` default) |
| `customer_mobile` | `text` | Existing | Optional E.164/normalized contact number |
| `status` | `public.order_status NOT NULL DEFAULT 'pending'` | Existing + tightened | `'pending' | 'accepted' | 'preparing' | 'ready' | 'completed' | 'cancelled'` |
| `idempotency_key` | `text NOT NULL` | **New** | Client-generated UUID; `UNIQUE (restaurant_id, idempotency_key)` |
| `tracking_token` | `uuid NOT NULL DEFAULT gen_random_uuid()` | **New** | Capability secret returned to ordering browser for scoped status/receipt reads |
| `subtotal_amount` | `numeric(10,2) NOT NULL DEFAULT 0 CHECK (subtotal_amount >= 0)` | **New** | Pre-discount, pre-tax item sum |
| `discount_amount` | `numeric(10,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0)` | **New** | Server-computed active offer deduction |
| `tax_amount` | `numeric(10,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0)` | **New** | `ROUND((subtotal_amount - discount_amount) * tax_rate_bps / 10000.0, 2)` |
| `total_amount` | `numeric(10,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0)` | Existing + tightened | Authoritative `(subtotal - discount) + tax` |
| `offer_id` | `uuid REFERENCES public.offers(id) ON DELETE SET NULL` | **New** | Applied offer reference |
| `special_instructions` | `text CHECK (special_instructions IS NULL OR char_length(special_instructions) <= 500)` | **New** | Replaces static KDS `"No special instructions..."` placeholder |
| `locale` | `text NOT NULL DEFAULT 'en' CHECK (locale IN ('en','hi','gu'))` | **New** | Customer's active checkout language |
| `payment_method` | `text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','upi','card','online'))` | Existing + check | Payment selection |
| `payment_status` | `text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','pending','paid','refunded'))` | Existing + check | Payment lifecycle |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Existing | Creation timestamp |
| `accepted_at` / `completed_at` | `timestamptz` | **New** | Accurate prep-time & SLA timestamps |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | **New** | **Fixes `kitchen/page.tsx:83-88` always-null `avgPrepMins` bug** |

**`public.order_items`:**

| Column | Type & Constraints | Existing vs. New | Purpose |
|---|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Existing | Line item PK |
| `order_id` | `uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE` | Tightened (`NOT NULL`) | Order FK |
| `menu_item_id` | `uuid REFERENCES public.menu_items(id) ON DELETE SET NULL` | Existing | Source dish FK (survives dish deletion) |
| `name` | `text NOT NULL` | Existing + tightened | Frozen English/base dish name snapshot |
| `name_i18n` | `jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (public.is_valid_i18n_map(name_i18n))` | **New** | Frozen `{"en":..., "hi":..., "gu":...}` snapshot at order creation |
| `unit_price` | `numeric(10,2) NOT NULL CHECK (unit_price >= 0)` | **New** (backfilled from `price`) | Authoritative unit price snapshot (`price` column kept synced or deprecated cleanly in Phase 3) |
| `price` | `numeric(10,2) NOT NULL CHECK (price >= 0)` | Existing | Backward-compatible unit price mirror during migration |
| `quantity` | `integer NOT NULL CHECK (quantity BETWEEN 1 AND 99)` | Existing + check | Ordered quantity |
| `line_total` | `numeric(10,2) NOT NULL CHECK (line_total >= 0)` | **New** | `ROUND(unit_price * quantity, 2)` |
| `item_notes` | `text CHECK (item_notes IS NULL OR char_length(item_notes) <= 200)` | **New** | Per-dish customization note |

#### 8. `public.waiter_calls` (New Table)

| Column | Type & Constraints | Purpose |
|---|---|---|
| `id` | `uuid PRIMARY KEY DEFAULT gen_random_uuid()` | Call PK |
| `restaurant_id` | `uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE` | Tenant FK |
| `table_id` | `uuid NOT NULL REFERENCES public.tables(id) ON DELETE CASCADE` | Originating table FK |
| `call_type` | `public.waiter_call_type NOT NULL DEFAULT 'assistance'` | `'water' | 'bill' | 'assistance' | 'cutlery'` |
| `note` | `text CHECK (note IS NULL OR char_length(note) <= 200)` | Optional short guest note |
| `status` | `public.waiter_call_status NOT NULL DEFAULT 'pending'` | `'pending' | 'acknowledged' | 'resolved'` |
| `idempotency_key` | `text NOT NULL` | Client retry key (`UNIQUE (restaurant_id, idempotency_key)`) |
| `created_at` | `timestamptz NOT NULL DEFAULT now()` | Trigger time |
| `acknowledged_at` / `resolved_at` | `timestamptz` | Staff response timestamps |
| `handled_by` | `uuid REFERENCES auth.users(id) ON DELETE SET NULL` | Staff user who acknowledged/resolved |
| `updated_at` | `timestamptz NOT NULL DEFAULT now()` | Trigger-maintained |
| **Dedup Index** | `CREATE UNIQUE INDEX uq_waiter_calls_active_pending ON public.waiter_calls (restaurant_id, table_id) WHERE status = 'pending';` | Guarantees at most 1 open pending alert per table at any instant |

### 2.5 Required Performance Indexes & Triggers

```sql
CREATE INDEX IF NOT EXISTS idx_restaurant_users_user_active ON public.restaurant_users (user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_tables_restaurant_active ON public.tables (restaurant_id, is_active, table_number);
CREATE INDEX IF NOT EXISTS idx_categories_restaurant_sort ON public.categories (restaurant_id, is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_cat ON public.menu_items (restaurant_id, category_id, is_available, sort_order);
CREATE INDEX IF NOT EXISTS idx_offers_restaurant_active_window ON public.offers (restaurant_id, is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_status_created ON public.orders (restaurant_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_id_tracking ON public.orders (id, tracking_token);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_waiter_calls_restaurant_status ON public.waiter_calls (restaurant_id, status, created_at DESC);

-- Attach set_updated_at trigger to all mutable tables:
-- restaurants, restaurant_users, tables, categories, menu_items, offers, orders, waiter_calls
```

---

## 3. i18n Data Architecture (`en`, `hi`, `gu`)

### 3.1 Static UI Dictionaries

1. **Bundle Layout & Compile-Time Key Safety:**
   - `src/i18n/messages/en.json` — Canonical source-of-truth key schema.
   - `src/i18n/messages/hi.json` — Hindi (`हिन्दी`) translations.
   - `src/i18n/messages/gu.json` — Gujarati (`ગુજરાતી`) translations.
   - `src/i18n/types.ts`:
     ```ts
     import type en from './messages/en.json';
     export type SupportedLocale = 'en' | 'hi' | 'gu';
     export type Messages = typeof en; // TypeScript compile error if hi.json or gu.json omits/renames any key
     ```
2. **Required Namespaces (`8` top-level keys):**
   - `common`: navigation labels, actions (`save`, `cancel`, `retry`, `loading`, `close`), dietary labels (`Veg`/`शाकाहारी`/`શાકાહારી`, `Non-Veg`, `Egg`, `Vegan`), currency/tax labels.
   - `menu`: search placeholder, category tabs, popular carousel heading, `Add`, `Sold Out`, `Spice Level`, allergen warnings.
   - `cart`: checkout header, payment methods (`UPI / Online`, `Cash`), special instructions placeholder, promo code input, subtotal/discount/tax/total labels, `Place Order`.
   - `orders`: empty states, `OrderStatusStepper` steps (`Pending`, `Accepted`, `Preparing`, `Ready`, `Completed`, `Cancelled`), `View Receipt`, printable receipt labels.
   - `waiter`: `Call Waiter` CTA, quick reasons (`Water`, `Request Bill`, `Assistance`, `Cutlery`), cooldown countdown (`Waiter notified`), acknowledgment toast.
   - `admin`: CRUD table headers, `FileUploadDropzone` errors, `TableQrCard` print/download/rotate labels, `BrandThemeCustomizer` WCAG AA notices.
   - `kds`: live queue tabs, `WaiterAlertBanner`, `Print Ticket`, `Hold`, `Cancel Order`, prep-time analytics labels.
   - `errors`: network failure, invalid QR token, cooldown active, idempotency replay, validation errors.
3. **Locale Resolution & `<html lang>` / Subtree Propagation:**
   - **Resolution Priority:**
     1. `?lang=` URL query param — **only if** present in `restaurant.enabled_languages`
     2. Slug-scoped client preference (`rm:v1:locale:${slug}`) — **only if** in `restaurant.enabled_languages`
     3. `restaurant.default_language`
     4. `'en'` fallback.
   - **DOM Binding (`docs/01-design-system.md` §4.1 & §4.3 parity):**
     - `I18nProvider` updates `document.documentElement.lang = locale` immediately on locale switch (and SSR sets initial `<html lang>` when known).
     - Mixed-script previews (`/design-system` specimens and `/admin` multi-language editors) wrap nested blocks in `<section lang="hi">` or `<section lang="gu">`. Because `docs/01-design-system.md` binds `:where(:lang(hi), :lang(gu))` directly on `--md-ref-typeface-plain` and `--md-sys-typescale-font-plain` with `letter-spacing: 0px`, expanded line-heights (`1.45x–1.67x`), and the `12px` floor, nested subtrees render accurate Devanagari and Gujarati typography without reloading.
4. **Western Numeral & Currency Invariant:**
   - All prices, quantities, table badges, and timestamps format via `src/i18n/format.ts` using `Intl.NumberFormat('en-IN-u-nu-latn', { style: 'currency', currency })` (or `nu-latn` numbering system for any currency) and `tabular-nums`, guaranteeing unambiguous Western Arabic digits (`0–9`) across `en`, `hi`, and `gu` screens.

### 3.2 Dynamic Menu, Restaurant & Order Snapshot Content

**Canonical Choice: `jsonb` Translation Maps (`*_i18n`) + Frozen Order Snapshots.**

- **Why `jsonb` maps over separate normalized `*_translations` tables:**
  1. **Zero Extra JOINs on Hot Customer Reads:** Customer `/r/[slug]/menu` loads categories + menu items + offers in a single nested PostgREST query without 3× translation outer joins.
  2. **Atomic Order Item Snapshots:** `place_order_idempotent` copies `menu_items.name_i18n` directly into `order_items.name_i18n` in one `INSERT ... SELECT` statement, guaranteeing that KDS staff (viewing in Hindi/Gujarati/English) and customer receipts (viewing in the customer's chosen locale) remain accurate even if an Admin later renames or deletes a dish.
  3. **Strict Integrity:** `public.is_valid_i18n_map(...)` enforces `{'en','hi','gu'}` keys and non-empty strings at the Postgres `CHECK` constraint layer.
- **Deterministic Fallback Resolver (`resolveLocalizedText`):**
  ```ts
  export function resolveLocalizedText(
    i18nMap: Partial<Record<SupportedLocale, string>> | null | undefined,
    fallbackText: string | null | undefined,
    requestedLocale: SupportedLocale,
    restaurantDefaultLocale: SupportedLocale = 'en'
  ): string {
    return (
      i18nMap?.[requestedLocale]?.trim() ||
      i18nMap?.[restaurantDefaultLocale]?.trim() ||
      i18nMap?.en?.trim() ||
      fallbackText?.trim() ||
      ''
    );
  }
  ```

---

## 4. Storage Buckets (`restaurant-logos`, `dish-images`) & Image Pipeline

### 4.1 Bucket Specifications (`GET /storage/buckets` = `[]` currently)

| Bucket ID | `public` | Max File Size | Allowed MIME Types | Canonical Object Path Convention |
|---|---|---|---|---|
| `restaurant-logos` | `true` | `2 MiB` (`2,097,152` bytes) | `image/png`, `image/jpeg`, `image/webp` | `{restaurant_id}/logo/{uuid}.{ext}` |
| `dish-images` | `true` | `5 MiB` (`5,242,880` bytes) | `image/png`, `image/jpeg`, `image/webp` | `{restaurant_id}/dishes/{menu_item_id}/{uuid}.{ext}` |

> **Security Decision — Block `image/svg+xml`:** SVG files can embed executable `<script>` payloads when served directly from a public origin. Both buckets strictly omit `image/svg+xml` and allow only raster formats (`png`, `jpeg`, `webp`).

### 4.2 `storage.objects` RLS Policies

```sql
-- Public read for menu & portal branding images
CREATE POLICY "storage_public_read_brand_and_dishes"
ON storage.objects FOR SELECT
TO public
USING (bucket_id IN ('restaurant-logos', 'dish-images'));

-- Authenticated owner/manager write scoped strictly to their restaurant_id folder prefix
CREATE POLICY "storage_admin_insert_scoped"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id IN ('restaurant-logos', 'dish-images')
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.auth_has_restaurant_role(
    ((storage.foldername(name))[1])::uuid,
    ARRAY['owner', 'manager']::public.staff_role[]
  )
);

CREATE POLICY "storage_admin_update_scoped"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id IN ('restaurant-logos', 'dish-images')
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.auth_has_restaurant_role(
    ((storage.foldername(name))[1])::uuid,
    ARRAY['owner', 'manager']::public.staff_role[]
  )
);

CREATE POLICY "storage_admin_delete_scoped"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id IN ('restaurant-logos', 'dish-images')
  AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND public.auth_has_restaurant_role(
    ((storage.foldername(name))[1])::uuid,
    ARRAY['owner', 'manager']::public.staff_role[]
  )
);
```

### 4.3 Client Upload, Image Delivery (`next.config.mjs`) & Orphan Cleanup

1. **Client Pre-Upload Optimization (`FileUploadDropzone`):** Because remote `kmqdezdtwlzwziajcpyg` reports `features.imageTransformation.enabled: false`, Supabase `/render/image/public/` resizing is unavailable. Admin uploads resize/transcode client-side to WebP (`max 512×512` for logos; `max 1200×900` for dishes) before uploading to Storage.
2. **`next.config.mjs` `images.remotePatterns` Update (Phase 3):** Add:
   ```js
   {
     protocol: 'https',
     hostname: 'kmqdezdtwlzwziajcpyg.supabase.co',
     port: '',
     pathname: '/storage/v1/object/public/**',
   }
   ```
3. **Orphan Cleanup Strategy:**
   - On logo/dish image replacement: upload new `{uuid}.webp` -> `UPDATE` DB `logo_url` / `image_url` -> delete old Storage object path on success (`supabase.storage.from(bucket).remove([oldPath])`). If DB update fails, delete the newly uploaded path immediately.
   - On `menu_items` deletion: Admin UI deletes the associated `dish-images` object after DB row deletion succeeds (or if `DELETE` fails due to `order_items` / policy, archive via `is_available = false`).

---

## 5. Realtime Channels & Event Topology

### 5.1 Remote Capacity Constraints (`GET /config/realtime`)

- `max_concurrent_users`: **`200`**
- `max_events_per_second`: **`100`** (`100 KB/s`, `256 KB` max payload)
- `max_channels_per_client`: **`100`**
- `presence_enabled`: **`false`** (Do **not** use Realtime Presence anywhere)

### 5.2 Channel Matrix & Race-Condition Fixes

| Channel Name | Mechanism | Subscribers | Filter / Scoping | Events & Behavior |
|---|---|---|---|---|
| `kds-orders:${restaurantId}` | `postgres_changes` (`orders`) | Authenticated Staff (`/kitchen`, `/admin/orders`) | `schema: 'public', table: 'orders', filter: 'restaurant_id=eq.${restaurantId}'` | `INSERT` / `UPDATE` on `orders` triggers `/sounds/new-order.mp3` (with WebAudio/gesture unlock fallback) and refetches `orders` with `order_items(*), tables(table_number,label)`. **Race Fix:** Because `place_order_idempotent` inserts `orders` + `order_items` in **one Postgres transaction**, WAL commits both together—eliminating `cart/page.tsx` + `useKitchenOrders.ts:96-100` empty `order_items: []` races. |
| `kds-waiter:${restaurantId}` | `postgres_changes` (`waiter_calls`) | Authenticated Staff (`/kitchen`, `/admin`) | `schema: 'public', table: 'waiter_calls', filter: 'restaurant_id=eq.${restaurantId}'` | `INSERT` / `UPDATE` updates `WaiterAlertBanner`, plays alert chime on `pending`, and clears on `acknowledged` / `resolved`. |
| `order-track:${orderId}:${trackingToken}` | **Realtime Broadcast** (RLS-safe) | Customer (`anon`) on `/r/[slug]/success` & active `/r/[slug]/orders` | Capability-scoped topic containing 128-bit `tracking_token` | Triggered on `orders` status `UPDATE` (via DB `realtime.send` trigger if enabled on Postgres 17.6, or Next.js/Edge API hook on staff status update). Customer **never** subscribes to `postgres_changes` on `orders`. Unsubscribes automatically on unmount or terminal state (`completed`/`cancelled`) to conserve the `200` concurrent socket budget. |
| `table-waiter:${tableId}:${qrToken}` *(Optional)* | **Realtime Broadcast** | Customer (`anon`) after `request_waiter_call` | Capability-scoped topic | Emits `{ status: 'acknowledged' \| 'resolved' }` when staff handles a waiter call so `CallWaiterControl` flips from `"Waiter notified"` to `"On the way"`. |

**Resilience & Catch-Up Fallback:**
- On `visibilitychange` (mobile tab resume) or Realtime `CHANNEL_ERROR` / `TIMED_OUT`, staff hooks execute a full tenant-filtered refetch (`restaurant_id = restaurantId`, `.not('status', 'in', '("completed","cancelled")')`), and customer tracking views invoke `get_order_status(p_order_id, p_tracking_token)` RPC so missed socket frames never leave stale UI.

---

## 6. Row-Level Security (RLS) Boundaries & Security RPCs

> **Phase 3 Pre-Migration Reconciliation Caveat:** Remote `GET /database/migrations` returned `[]`, and live `pg_policies` / `pg_publication_tables` were not queried under the strict HTTP `GET`-only rule. At the start of Phase 3 (once Supabase MCP is connected), inspect existing `pg_policies` on all 7 tables, drop any legacy permissive policies (such as any header-based `x-customer-mobile` policies), enable `FORCE ROW LEVEL SECURITY` / `ENABLE ROW LEVEL SECURITY` on all 9 tables, and add `orders` and `waiter_calls` to `supabase_realtime` publication.

### 6.1 Authorization Helper Functions

```sql
CREATE OR REPLACE FUNCTION public.auth_has_restaurant_role(
  p_restaurant_id uuid,
  p_roles public.staff_role[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_users ru
    WHERE ru.restaurant_id = p_restaurant_id
      AND ru.user_id = auth.uid()
      AND ru.is_active = true
      AND ru.role = ANY(p_roles)
  );
$$;

REVOKE ALL ON FUNCTION public.auth_has_restaurant_role(uuid, public.staff_role[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_has_restaurant_role(uuid, public.staff_role[]) TO authenticated;
```

### 6.2 Per-Table RLS Policy Matrix

All 9 `public` tables enable RLS (`ALTER TABLE public.<t> ENABLE ROW LEVEL SECURITY;`).

| Table | `anon` (Customer QR Portal) | `authenticated` — `kitchen` / `waiter` | `authenticated` — `owner` / `manager` |
|---|---|---|---|
| **`restaurants`** | `SELECT`: `is_active = true` only. **No `INSERT/UPDATE/DELETE`.** | `SELECT`: member of `restaurant_id`. **No write.** | `SELECT`: member. `UPDATE`: `owner`/`manager` (profile, theme, logo, languages, tax). `INSERT`/`DELETE`: service role / platform onboarding only (or `owner` for own record restrictions). |
| **`restaurant_users`** | **None (`DENY ALL`).** | `SELECT`: `user_id = auth.uid()` (own memberships only). **No write.** | `SELECT`: `owner`/`manager` of `restaurant_id`. `INSERT`/`UPDATE`/`DELETE`: **`owner` only** (`owner` cannot deactivate/demote the last active `owner`). |
| **`tables`** | **None (`DENY ALL` on direct table `SELECT` so `qr_token` secrets of all tables cannot be enumerated!).** Resolved strictly via `resolve_restaurant_entry` RPC. | `SELECT`: member of `restaurant_id` (to display table numbers/labels on KDS). | `SELECT`, `INSERT`, `UPDATE`, `DELETE`: `owner`/`manager` of `restaurant_id` (incl. `qr_token` generation & rotation). |
| **`categories`** | `SELECT`: `is_active = true` AND parent `restaurant.is_active = true`. | `SELECT`: member of `restaurant_id`. | `SELECT`, `INSERT`, `UPDATE`, `DELETE`: `owner`/`manager` of `restaurant_id`. |
| **`menu_items`** | `SELECT`: parent `restaurant.is_active = true` AND parent `category.is_active = true` (returns both available and sold-out items so UI renders `"Sold Out"` badges). | `SELECT`: member of `restaurant_id`. `UPDATE`: optional stock toggle (`is_available`) if permitted; otherwise `owner`/`manager` only. | `SELECT`, `INSERT`, `UPDATE`, `DELETE`: `owner`/`manager` of `restaurant_id`. |
| **`offers`** | `SELECT`: `is_active = true` AND `(starts_at IS NULL OR starts_at <= now())` AND `(ends_at IS NULL OR ends_at > now())` AND parent `restaurant.is_active = true`. | `SELECT`: member of `restaurant_id`. | `SELECT`, `INSERT`, `UPDATE`, `DELETE`: `owner`/`manager` of `restaurant_id`. |
| **`orders`** | **Zero direct `SELECT`, `INSERT`, `UPDATE`, or `DELETE`!** Access strictly via `place_order_idempotent` and `get_order_status` / `get_orders_by_tokens` RPCs. | `SELECT`: member of `restaurant_id`. `UPDATE`: member of `restaurant_id` (prefer `update_order_status_staff` RPC for valid status transitions + `accepted_at`/`completed_at`). | `SELECT`, `UPDATE`: `owner`/`manager` of `restaurant_id`. `DELETE`: denied (soft-cancel via `status = 'cancelled'`). |
| **`order_items`** | **Zero direct `SELECT`, `INSERT`, `UPDATE`, or `DELETE`!** | `SELECT`: via `EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND auth_has_restaurant_role(o.restaurant_id, ARRAY['owner','manager','kitchen','waiter']::public.staff_role[]))`. | Same as staff `SELECT`. No direct client mutation after creation. |
| **`waiter_calls`** | **Zero direct `SELECT`, `INSERT`, `UPDATE`, or `DELETE`!** Created strictly via `request_waiter_call` RPC. | `SELECT`, `UPDATE` (`status`, `acknowledged_at`, `resolved_at`, `handled_by`): `owner`, `manager`, `kitchen`, `waiter` of `restaurant_id`. | `SELECT`, `UPDATE`, `DELETE`: `owner`/`manager` of `restaurant_id`. |

### 6.3 Security-Definer RPC Contracts (`SET search_path = public`)

All customer-facing mutations and token-scoped reads execute inside `SECURITY DEFINER` RPCs granted to `anon, authenticated` with strict server-side validation:

#### 1. `resolve_restaurant_entry(p_slug text, p_qr_token uuid DEFAULT NULL)`
- **Purpose:** Safe unauthenticated entry for `/r/[slug]` without exposing `tables.qr_token` via table `SELECT` RLS.
- **Behavior:**
  - Looks up active `restaurants` row by `slug`. Raises `P0002` (`RESTAURANT_NOT_FOUND`) if missing or `is_active = false`.
  - If `p_qr_token IS NOT NULL`: looks up `tables` where `restaurant_id = r.id AND qr_token = p_qr_token AND is_active = true`. If invalid/rotated, returns `{ valid_table: false, table: null, parcel_available: ... }` (or raises `INVALID_TABLE_TOKEN`) rather than trusting URL numbers (`r/[slug]/page.tsx:53` bug fixed).
  - If `p_qr_token IS NULL`: resolves the restaurant's virtual parcel table (`is_parcel_virtual = true` if configured) and marks `mode: 'parcel'`.
  - Returns sanitized restaurant config + resolved table (`id, table_number, label, is_parcel_virtual`) — **never returns other tables' `qr_token`s**.

#### 2. `place_order_idempotent(...)`
- **Signature:**
  ```sql
  public.place_order_idempotent(
    p_restaurant_slug text,
    p_qr_token uuid,              -- NULL only if virtual parcel order
    p_idempotency_key text,       -- Required client UUID
    p_customer_name text DEFAULT 'Guest',
    p_customer_mobile text DEFAULT NULL,
    p_payment_method text DEFAULT 'cash',
    p_items jsonb DEFAULT '[]'::jsonb, -- [{ "menu_item_id": uuid, "quantity": int, "item_notes": text? }]
    p_offer_code text DEFAULT NULL,
    p_special_instructions text DEFAULT NULL,
    p_locale text DEFAULT 'en'
  ) RETURNS jsonb
  ```
- **Atomic Transaction & Security Rules:**
  1. **Validate inputs:** Reject empty `p_idempotency_key`, empty `p_items`, `p_payment_method NOT IN ('cash','upi','card','online')`, or `p_locale NOT IN ('en','hi','gu')`.
  2. **Validate tenant & table:** Verify active `restaurants` by `p_restaurant_slug`. If `p_qr_token IS NOT NULL`, require matching active `tables` row (`restaurant_id = r.id, qr_token = p_qr_token, is_active = true`); else require `is_parcel = true` (resolving virtual parcel table if present).
  3. **Idempotency Replay Check (Under Advisory/Unique Guard):** Check `SELECT id, order_code, status, tracking_token, subtotal_amount, discount_amount, tax_amount, total_amount, created_at FROM public.orders WHERE restaurant_id = r.id AND idempotency_key = p_idempotency_key`. If found (or on `unique_violation` catch), **immediately return the existing order + `tracking_token` with `replayed: true`** — zero duplicate rows or duplicate KDS alerts.
  4. **Authoritative Server Pricing:** Lock/read `menu_items` joined with `categories` for `restaurant_id = r.id`. Reject if any item is missing, `is_available = false`, category `is_active = false`, or `quantity NOT BETWEEN 1 AND 99`. Compute `unit_price = mi.price`, `line_total = ROUND(mi.price * qty, 2)`, and `subtotal_amount = SUM(line_total)`. **Client-submitted prices are never accepted.**
  5. **Authoritative Offer & Tax Calculation:**
     - If `p_offer_code` is provided (or highest-value automatic active `offers` row qualifies within `[starts_at, ends_at]` and `subtotal_amount >= min_order_amount`), compute `discount_amount` scoped to `order`, `category`, or `item`, capped by `max_discount_amount` and `subtotal_amount`.
     - Compute `tax_amount = ROUND((subtotal_amount - discount_amount) * r.tax_rate_bps / 10000.0, 2)` and `total_amount = (subtotal_amount - discount_amount) + tax_amount`.
  6. **Single-Transaction Insert:** `INSERT INTO public.orders (...) RETURNING ...` followed by `INSERT INTO public.order_items (order_id, menu_item_id, name, name_i18n, price, unit_price, quantity, line_total, item_notes)` copying `mi.name` & `mi.name_i18n` snapshot. Commits together so KDS Realtime never sees an order without items.
  7. **Return:** `{ order_id, order_code, tracking_token, status, subtotal_amount, discount_amount, tax_amount, total_amount, currency, created_at, replayed }`.

#### 3. `request_waiter_call(...)`
- **Signature:**
  ```sql
  public.request_waiter_call(
    p_restaurant_slug text,
    p_qr_token uuid,
    p_idempotency_key text,
    p_call_type public.waiter_call_type DEFAULT 'assistance',
    p_note text DEFAULT NULL
  ) RETURNS jsonb
  ```
- **Security & Spam Prevention Rules:**
  1. Requires active restaurant (`p_restaurant_slug`) AND valid active **dine-in** `tables` row (`qr_token = p_qr_token, is_active = true, is_parcel_virtual = false`). Rejects parcel/forged requests.
  2. **Idempotency:** If `(restaurant_id, idempotency_key)` already exists, returns existing row (`replayed: true`).
  3. **Active Pending Dedup & 45s Cooldown:** Checks `waiter_calls` for `restaurant_id = r.id AND table_id = t.id AND (status = 'pending' OR created_at > now() - interval '45 seconds')`. If an active/recent call exists, returns `{ throttled: true, retry_after_seconds, active_call_id, status }` cleanly without creating duplicate alerts (matching `docs/01-design-system.md:490` `"Waiter notified • 0:45"`).
  4. Otherwise inserts `waiter_calls`, triggering Realtime `kds-waiter:${restaurantId}` alert, and returns `{ id, status: 'pending', created_at, cooldown_seconds: 45 }`.

#### 4. `get_order_status(p_order_id uuid, p_tracking_token uuid)` & `get_orders_by_tokens(p_orders jsonb)`
- **Purpose:** Replaces direct `anon` `orders` queries (`success/page.tsx:45-49`, `orders/page.tsx:80-97`) and spoofable `x-customer-mobile` headers.
- **Behavior:** Returns order header (`id, order_code, status, subtotal_amount, discount_amount, tax_amount, total_amount, payment_method, payment_status, special_instructions, locale, created_at, updated_at`), table label, and `order_items` (`name, name_i18n, unit_price, quantity, line_total, item_notes`) **only** where `(id, tracking_token)` matches the secret UUID issued at checkout. Customer mobile numbers of other guests are never queryable.

#### 5. Staff & Admin RPCs (`authenticated` only)
- `rotate_table_qr_token(p_table_id uuid)`: Verifies `auth_has_restaurant_role(table.restaurant_id, ARRAY['owner','manager']::public.staff_role[])`, updates `qr_token = gen_random_uuid()`, returns updated table row.
- `update_order_status_staff(p_order_id uuid, p_next_status public.order_status)`: Verifies active staff membership (`owner`, `manager`, `kitchen`, `waiter`) for `order.restaurant_id`, enforces valid state transitions (preventing edits once `'completed'` or `'cancelled'`), stamps `accepted_at` (on `'accepted'`/`'preparing'`) and `completed_at` (on `'completed'`), and returns the updated row.

---

## 7. Phase 3 Implementation Checklist (Supabase MCP Ready)

1. Connect Supabase MCP to `kmqdezdtwlzwziajcpyg` and inspect existing `pg_policies`, `pg_indexes`, `pg_publication_tables`, and sample rows.
2. Apply idempotent SQL migrations (`01_schema_extensions.sql`, `02_rls_policies.sql`, `03_security_rpcs.sql`, `04_storage_buckets.sql`, `05_realtime_publication.sql`) and regenerate `src/types/database.types.ts` via Supabase CLI/MCP.
3. Update remote Auth `site_url`, `uri_allow_list`, and `disable_signup` settings; update `next.config.mjs` `images.remotePatterns` for `kmqdezdtwlzwziajcpyg.supabase.co`.
4. Replace `src/lib/supabase/client.ts` and `src/app/r/[slug]/layout.tsx` with the separated `@supabase/ssr` staff clients and non-persisting `anon-portal.ts` client.
5. Verify RLS boundaries with automated tests: `anon` blocked from direct `orders`/`order_items`/`waiter_calls`/`tables`/`restaurant_users` access, cross-tenant staff blocked, `place_order_idempotent` server-price & tax integrity verified, and `request_waiter_call` + Realtime delivery verified.
