-- Rollback for supabase/migrations/20261221130000_guest_reviews_posted.sql: the function and the column go away (every "says they posted" answer is DELETED)
-- and the guard returns to its previous body. Deploy the code that no longer reads google_posted_at first.
-- Never applied automatically; run with: node scripts/apply-migration.mjs <this file>
drop function if exists public.guest_review_posted_google(uuid, text);

create or replace function app.guest_reviews_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.restaurant_id is distinct from old.restaurant_id or new.source is distinct from old.source then
    raise exception 'review-locked' using errcode = '23514';
  end if;
  if old.source = 'guest' and current_user in ('authenticated', 'anon') and (
       new.rating is distinct from old.rating or new.comment is distinct from old.comment or new.guest_name is distinct from old.guest_name
       or new.reviewed_at is distinct from old.reviewed_at or new.table_number is distinct from old.table_number
       or new.order_id is distinct from old.order_id or new.guest_key is distinct from old.guest_key
       or new.google_opened_at is distinct from old.google_opened_at) then
    raise exception 'review-locked' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end
$$;

alter table public.guest_reviews drop column if exists google_posted_at;
