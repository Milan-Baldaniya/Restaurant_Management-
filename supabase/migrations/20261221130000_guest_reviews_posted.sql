-- Guest reviews, round 2: what the guest says after coming back from Google.
-- Opening Google's page proves nothing about a review being posted, so the menu asks the guest when they return ("Did you post it?") and records the answer in
-- google_posted_at. It is the guest's own word (Google cannot be asked), and the back office labels it that way ("Says they posted"), apart from "Opened Google".
-- Additive and safe for a running build: a nullable column and one new function. Apply BEFORE deploying the code that reads the column.

alter table public.guest_reviews add column if not exists google_posted_at timestamptz;

-- The guest's own fields stay locked for the owner, the new one included.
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
       or new.google_opened_at is distinct from old.google_opened_at or new.google_posted_at is distinct from old.google_posted_at) then
    raise exception 'review-locked' using errcode = '23514';
  end if;
  new.updated_at := now();
  return new;
end
$$;

-- Only the device that wrote the review can say it posted. Saying it also counts as having opened Google.
create or replace function public.guest_review_posted_google(p_review uuid, p_guest_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  update public.guest_reviews
     set google_posted_at = coalesce(google_posted_at, now()), google_opened_at = coalesce(google_opened_at, now())
   where id = p_review and guest_key = p_guest_key and source = 'guest';
  return jsonb_build_object('ok', found);
end
$$;

revoke all on function public.guest_review_posted_google(uuid, text) from public;
grant execute on function public.guest_review_posted_google(uuid, text) to anon, authenticated, service_role;
