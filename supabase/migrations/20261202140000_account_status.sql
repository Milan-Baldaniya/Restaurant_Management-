-- 12/12  Stop one restaurant from taking over another person's account.
--
-- Inviting an email that already has an account used to make a "recovery" sign-in link for that account, which let the inviter sign in as them
-- (and so reach their other restaurants). The server now asks this function first. It reports whether an address already has an account, whether
-- the person has ever signed in or confirmed it, and how many restaurants they belong to OTHER than the one asking. The routes then follow one
-- rule: a link is made only for an address that is new, or invited but never used and tied to no other restaurant; anyone else is simply added to
-- the team and signs in with their own password. Service key only.

create or replace function public.operator_account_status(p_email text, p_except uuid default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select jsonb_build_object(
        'userId', u.id,
        'confirmed', u.email_confirmed_at is not null or u.last_sign_in_at is not null,
        'otherMemberships', (select count(*) from public.restaurant_users ru where ru.user_id = u.id and ru.restaurant_id is distinct from p_except))
       from auth.users u where lower(u.email) = lower(btrim(p_email)) limit 1),
    jsonb_build_object('userId', null, 'confirmed', false, 'otherMemberships', 0))
$$;

revoke all on function public.operator_account_status(text, uuid) from public;
grant execute on function public.operator_account_status(text, uuid) to service_role;
