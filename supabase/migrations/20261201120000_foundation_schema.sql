-- 1/4  Foundation schema: additive columns, tenant-safe constraints, new tables, indexes, backfill.
--
-- Multi-tenant model: one shared database, every tenant table carries `restaurant_id`, and rows may only reference rows of the
-- SAME restaurant (composite foreign keys), so a bug or a hostile client cannot link one restaurant's data to another's.
-- Nothing here removes data. Existing orders keep their numbers: legacy `total_amount` was the pre-tax subtotal, so those rows
-- are backfilled with subtotal = total and tax = 0, which is exactly what was stored.
-- Policies, grants and triggers follow in 20261201120100_security_rls.sql.

-- ── restaurants ───────────────────────────────────────────────────────────────────────────────────────────────────────
update public.restaurants set is_active = true where is_active is null;

alter table public.restaurants
  alter column is_active set not null,
  alter column created_at set not null,
  add column if not exists brand_seed text,
  add column if not exists currency text not null default 'INR',
  add column if not exists tax_rate_bps integer not null default 500,
  add column if not exists enabled_locales text[] not null default array['en', 'hi', 'gu'],
  add column if not exists default_locale text not null default 'en',
  add column if not exists timezone text not null default 'Asia/Kolkata',
  add column if not exists require_table_token boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

alter table public.restaurants
  add constraint restaurants_brand_seed_hex check (brand_seed is null or brand_seed ~ '^#[0-9A-Fa-f]{6}$'),
  add constraint restaurants_currency_code check (currency ~ '^[A-Z]{3}$'),
  add constraint restaurants_tax_rate check (tax_rate_bps between 0 and 2800),
  add constraint restaurants_locales check (enabled_locales <@ array['en', 'hi', 'gu']::text[] and 'en' = any (enabled_locales) and default_locale = any (enabled_locales)),
  add constraint restaurants_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40 and slug <> all (array['demo', 'admin', 'kitchen', 'api', 'auth'])),
  add constraint restaurants_name_length check (char_length(btrim(name)) between 1 and 80);

-- ── restaurant_users: who may work for which restaurant, and as what ───────────────────────────────────────────────────
alter table public.restaurant_users
  alter column created_at type timestamptz using created_at at time zone 'UTC';

-- The legacy single role "staff" was a kitchen login; it becomes "kitchen". Nobody is promoted.
update public.restaurant_users set role = 'kitchen' where role is null or role not in ('owner', 'manager', 'kitchen', 'waiter');

alter table public.restaurant_users
  alter column created_at set default now(),
  alter column created_at set not null,
  alter column user_id set not null,
  alter column restaurant_id set not null,
  alter column role set not null,
  alter column role set default 'kitchen',
  add column if not exists display_name text,
  add column if not exists email text,
  add column if not exists is_active boolean not null default true,
  add column if not exists invited_by uuid references auth.users (id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

update public.restaurant_users ru
   set email = lower(u.email), display_name = coalesce(ru.display_name, initcap(split_part(u.email, '@', 1)))
  from auth.users u
 where u.id = ru.user_id;

alter table public.restaurant_users
  add constraint restaurant_users_role_check check (role in ('owner', 'manager', 'kitchen', 'waiter')),
  add constraint restaurant_users_one_row_per_user unique (restaurant_id, user_id);

create index if not exists restaurant_users_user_idx on public.restaurant_users (user_id) where is_active;

-- ── categories ────────────────────────────────────────────────────────────────────────────────────────────────────────
update public.categories set sort_order = 0 where sort_order is null;

alter table public.categories
  alter column restaurant_id set not null,
  alter column sort_order set not null,
  alter column created_at set not null,
  add column if not exists translations jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

alter table public.categories
  add constraint categories_name_length check (char_length(btrim(name)) between 1 and 60),
  add constraint categories_translations_object check (jsonb_typeof(translations) = 'object'),
  add constraint categories_id_restaurant_key unique (id, restaurant_id);

create index if not exists categories_restaurant_sort_idx on public.categories (restaurant_id, sort_order);

-- ── menu_items ────────────────────────────────────────────────────────────────────────────────────────────────────────
update public.menu_items set is_available = true where is_available is null;

alter table public.menu_items
  alter column restaurant_id set not null,
  alter column category_id set not null,
  alter column is_available set not null,
  alter column created_at set not null,
  add column if not exists translations jsonb not null default '{}'::jsonb,
  add column if not exists dietary text,
  add column if not exists is_popular boolean not null default false,
  add column if not exists spice_level smallint,
  add column if not exists prep_minutes smallint,
  add column if not exists sort_order integer not null default 0,
  add column if not exists updated_at timestamptz not null default now();

with ordered as (
  select id, row_number() over (partition by category_id order by created_at, id) as rn from public.menu_items
)
update public.menu_items m set sort_order = ordered.rn from ordered where ordered.id = m.id;

alter table public.menu_items
  add constraint menu_items_name_length check (char_length(btrim(name)) between 1 and 80),
  add constraint menu_items_description_length check (description is null or char_length(description) <= 500),
  add constraint menu_items_price_range check (price >= 0 and price < 1000000),
  add constraint menu_items_dietary check (dietary is null or dietary in ('veg', 'non_veg', 'egg')),
  add constraint menu_items_spice check (spice_level is null or spice_level between 0 and 3),
  add constraint menu_items_prep check (prep_minutes is null or prep_minutes between 1 and 240),
  add constraint menu_items_translations_object check (jsonb_typeof(translations) = 'object'),
  -- Photos live in storage and are referenced by URL; a data: URL would bloat the row and every menu read.
  add constraint menu_items_image_url check (image_url is null or (image_url ~ '^https?://' and char_length(image_url) <= 2048)) not valid;

-- A dish must sit in a category of its own restaurant.
alter table public.menu_items drop constraint menu_items_category_id_fkey;
alter table public.menu_items
  add constraint menu_items_category_fkey foreign key (category_id, restaurant_id) references public.categories (id, restaurant_id) on delete cascade;

create index if not exists menu_items_restaurant_category_idx on public.menu_items (restaurant_id, category_id, sort_order);

-- ── tables (dining tables with a QR code) ─────────────────────────────────────────────────────────────────────────────
update public.tables set is_active = true where is_active is null;

alter table public.tables
  alter column is_active set not null,
  alter column created_at set not null,
  add column if not exists qr_token text not null default encode(extensions.gen_random_bytes(8), 'hex'),
  add column if not exists qr_rotated_at timestamptz not null default now(),
  add column if not exists label text,
  add column if not exists seats smallint,
  add column if not exists updated_at timestamptz not null default now();

alter table public.tables
  add constraint tables_number_range check (table_number between 0 and 999),
  add constraint tables_label_length check (label is null or char_length(label) <= 40),
  add constraint tables_seats_range check (seats is null or seats between 1 and 99),
  add constraint tables_id_restaurant_key unique (id, restaurant_id);

-- ── orders ────────────────────────────────────────────────────────────────────────────────────────────────────────────
-- The legacy column was `timestamp without time zone`, always written by the server clock in UTC.
alter table public.orders
  alter column created_at type timestamptz using created_at at time zone 'UTC';

alter table public.orders
  alter column created_at set not null,
  alter column restaurant_id set not null,
  alter column total_amount set not null,
  alter column payment_method set not null,
  alter column payment_status set not null,
  add column if not exists order_number integer,
  add column if not exists subtotal numeric(12, 2),
  add column if not exists discount_amount numeric(12, 2) not null default 0,
  add column if not exists tax_amount numeric(12, 2) not null default 0,
  add column if not exists tax_rate_bps integer,
  add column if not exists promo_code text,
  add column if not exists instructions text not null default '',
  add column if not exists accepted_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists on_hold boolean not null default false,
  add column if not exists prep_checked uuid[] not null default '{}',
  add column if not exists idempotency_key text,
  add column if not exists guest_key text,
  add column if not exists updated_at timestamptz not null default now();

-- Legacy rows: the stored total was the pre-tax subtotal, and no tax or discount was ever recorded.
update public.orders set subtotal = total_amount, tax_amount = 0, discount_amount = 0, tax_rate_bps = 0 where subtotal is null;

with numbered as (
  select id, row_number() over (partition by restaurant_id order by created_at, id) as rn from public.orders
)
update public.orders o set order_number = numbered.rn from numbered where numbered.id = o.id;

alter table public.orders
  alter column order_number set not null,
  alter column subtotal set not null,
  alter column tax_rate_bps set not null;

alter table public.orders
  add constraint orders_restaurant_number_key unique (restaurant_id, order_number),
  add constraint orders_total_consistent check (total_amount = subtotal - discount_amount + tax_amount),
  add constraint orders_amounts_nonnegative check (subtotal >= 0 and discount_amount >= 0 and tax_amount >= 0 and total_amount >= 0),
  add constraint orders_payment_method check (payment_method in ('cash', 'upi')),
  add constraint orders_payment_status check (payment_status in ('pending', 'paid', 'refunded')),
  add constraint orders_instructions_length check (char_length(instructions) <= 300),
  add constraint orders_guest_key_length check (guest_key is null or char_length(guest_key) between 16 and 128),
  add constraint orders_tax_rate check (tax_rate_bps between 0 and 2800);

-- An order's table must belong to the order's restaurant. Deleting a table keeps the order and forgets only the table.
alter table public.orders drop constraint orders_table_id_fkey;
alter table public.orders
  add constraint orders_table_fkey foreign key (table_id, restaurant_id) references public.tables (id, restaurant_id) on delete set null (table_id);

create unique index if not exists orders_idempotency_key_idx on public.orders (restaurant_id, idempotency_key) where idempotency_key is not null;
create index if not exists orders_restaurant_created_idx on public.orders (restaurant_id, created_at desc);
create index if not exists orders_active_idx on public.orders (restaurant_id, created_at) where status not in ('completed', 'cancelled');
create index if not exists orders_guest_key_idx on public.orders (guest_key) where guest_key is not null;
create index if not exists orders_table_idx on public.orders (table_id) where table_id is not null;

-- ── order_items ───────────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.order_items
  add column if not exists restaurant_id uuid,
  add column if not exists name_i18n jsonb not null default '{}'::jsonb,
  add column if not exists dietary text,
  add column if not exists image_url text,
  add column if not exists created_at timestamptz not null default now();

update public.order_items oi set restaurant_id = o.restaurant_id, created_at = o.created_at from public.orders o where o.id = oi.order_id;

alter table public.order_items
  alter column order_id set not null,
  alter column restaurant_id set not null,
  alter column name set not null,
  alter column price set not null,
  alter column quantity set not null;

alter table public.order_items
  add constraint order_items_restaurant_fkey foreign key (restaurant_id) references public.restaurants (id) on delete cascade,
  add constraint order_items_quantity_range check (quantity between 1 and 99),
  add constraint order_items_price_nonnegative check (price >= 0),
  add constraint order_items_dietary check (dietary is null or dietary in ('veg', 'non_veg', 'egg'));

-- Deleting a dish must never be blocked by the orders that once contained it: the line keeps its own name and price.
alter table public.order_items drop constraint order_items_menu_item_id_fkey;
alter table public.order_items
  add constraint order_items_menu_item_id_fkey foreign key (menu_item_id) references public.menu_items (id) on delete set null;

create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_menu_item_idx on public.order_items (menu_item_id) where menu_item_id is not null;
create index if not exists order_items_restaurant_idx on public.order_items (restaurant_id);

-- ── order_counters: the next human-readable order number, per restaurant, without gaps under concurrency ─────────────
create table public.order_counters (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  last_number integer not null default 0
);
insert into public.order_counters (restaurant_id, last_number)
select restaurant_id, max(order_number) from public.orders group by restaurant_id;

-- ── offers (promo codes) ──────────────────────────────────────────────────────────────────────────────────────────────
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  code text not null,
  title text not null,
  description text not null default '',
  translations jsonb not null default '{}'::jsonb,
  percent_off numeric(5, 2) not null,
  min_subtotal numeric(12, 2) not null default 0,
  max_discount numeric(12, 2),
  is_active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  max_redemptions integer,
  redeemed_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_code_format check (code ~ '^[A-Z0-9]{4,16}$'),
  constraint offers_title_length check (char_length(btrim(title)) between 1 and 80),
  constraint offers_description_length check (char_length(description) <= 300),
  constraint offers_translations_object check (jsonb_typeof(translations) = 'object'),
  constraint offers_percent check (percent_off > 0 and percent_off <= 100),
  constraint offers_min_subtotal check (min_subtotal >= 0),
  constraint offers_max_discount check (max_discount is null or max_discount > 0),
  constraint offers_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  constraint offers_redemptions check (max_redemptions is null or max_redemptions > 0),
  constraint offers_redeemed_nonnegative check (redeemed_count >= 0),
  constraint offers_code_per_restaurant unique (restaurant_id, code)
);

-- ── waiter_calls ──────────────────────────────────────────────────────────────────────────────────────────────────────
create table public.waiter_calls (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_number integer not null check (table_number between 0 and 999),
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  acknowledged_by uuid references auth.users (id) on delete set null
);
create index waiter_calls_open_idx on public.waiter_calls (restaurant_id, created_at) where acknowledged_at is null;
create index waiter_calls_recent_idx on public.waiter_calls (restaurant_id, table_number, created_at desc);

-- ── audit_log: who changed what. No foreign key on purpose: the history outlives a deleted restaurant's rows. ───────────
create table public.audit_log (
  id bigint generated always as identity primary key,
  restaurant_id uuid not null,
  actor_id uuid,
  actor_email text,
  action text not null check (action in ('insert', 'update', 'delete')),
  entity text not null,
  entity_id text,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_restaurant_idx on public.audit_log (restaurant_id, created_at desc);
