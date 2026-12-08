-- Fix for 20261210120000: a CHECK passes when its condition is NULL, so a buy_get offer with no buy_qty or get_qty slipped through
-- `buy_qty between 1 and 20 and get_qty between 1 and 20`. Found by tests/db/offers-auto.test.mjs. The condition is now NULL-proof.
alter table public.offers drop constraint if exists offers_buy_get_qty;
alter table public.offers add constraint offers_buy_get_qty check (kind = 'percent' or coalesce(buy_qty between 1 and 20 and get_qty between 1 and 20, false));
