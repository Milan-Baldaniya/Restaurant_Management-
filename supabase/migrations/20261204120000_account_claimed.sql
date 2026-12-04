-- An account is "claimed" once the person has really signed in AND chosen their own password.
--
-- A mobile number or email is only typed in by whoever adds a person to a team; it is never verified. Until the person has signed in and
-- replaced the temporary password they were first given, that password is known to the restaurant that created the account, so a second
-- restaurant must not be handed the same account (its owner could sign in there with the password they know). The server (provisionMember)
-- adds a person to another restaurant only when `claimed` is true (or issues a fresh temporary password when the account belongs to no
-- other restaurant). Same function and grants as before, plus the `claimed` key in both match objects.

create or replace function public.operator_account_lookup(
  p_email text default null,
  p_mobile text default null,
  p_except uuid default null
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_mobile text := nullif(btrim(coalesce(p_mobile, '')), '');
  v_synth text := case when v_mobile ~ '^[0-9]{10}$' then 'mobile-' || v_mobile || '@phone.restaurant.local' else null end;
  v_email_match jsonb := null;
  v_mobile_match jsonb := null;
begin
  if v_email is not null then
    select jsonb_build_object(
      'userId', u.id,
      'email', lower(u.email),
      'mobile', coalesce(
        nullif(u.raw_user_meta_data ->> 'mobile', ''),
        (select ru.mobile from public.restaurant_users ru where ru.user_id = u.id and ru.mobile is not null order by ru.is_active desc, ru.created_at desc limit 1)
      ),
      'hasRealEmail', coalesce(
        (u.raw_user_meta_data ->> 'has_real_email')::boolean,
        lower(u.email) !~ '^mobile-[0-9]{10}@phone\.restaurant\.local$'
      ),
      'confirmed', (u.email_confirmed_at is not null or u.last_sign_in_at is not null),
      'claimed', (u.last_sign_in_at is not null and coalesce(u.raw_user_meta_data ->> 'must_change_password', 'false') <> 'true'),
      'otherMemberships', (select count(*) from public.restaurant_users ru where ru.user_id = u.id and ru.restaurant_id is distinct from p_except),
      'isCompanyUser', exists (select 1 from public.platform_staff ps where ps.user_id = u.id)
    )
    into v_email_match
    from auth.users u
    where lower(u.email) = v_email
    limit 1;
  end if;

  if v_mobile is not null then
    select jsonb_build_object(
      'userId', u.id,
      'email', lower(u.email),
      'mobile', coalesce(
        nullif(u.raw_user_meta_data ->> 'mobile', ''),
        (select ru.mobile from public.restaurant_users ru where ru.user_id = u.id and ru.mobile is not null order by ru.is_active desc, ru.created_at desc limit 1)
      ),
      'hasRealEmail', coalesce(
        (u.raw_user_meta_data ->> 'has_real_email')::boolean,
        lower(u.email) !~ '^mobile-[0-9]{10}@phone\.restaurant\.local$'
      ),
      'confirmed', (u.email_confirmed_at is not null or u.last_sign_in_at is not null),
      'claimed', (u.last_sign_in_at is not null and coalesce(u.raw_user_meta_data ->> 'must_change_password', 'false') <> 'true'),
      'otherMemberships', (select count(*) from public.restaurant_users ru where ru.user_id = u.id and ru.restaurant_id is distinct from p_except),
      'isCompanyUser', exists (select 1 from public.platform_staff ps where ps.user_id = u.id)
    )
    into v_mobile_match
    from auth.users u
    where u.raw_user_meta_data ->> 'mobile' = v_mobile
       or (v_synth is not null and lower(u.email) = v_synth)
       or exists (select 1 from public.restaurant_users ru where ru.user_id = u.id and ru.mobile = v_mobile)
    order by
      (u.raw_user_meta_data ->> 'mobile' = v_mobile) desc,
      (v_synth is not null and lower(u.email) = v_synth) desc,
      u.last_sign_in_at desc nulls last,
      u.created_at desc
    limit 1;
  end if;

  return jsonb_build_object('emailMatch', v_email_match, 'mobileMatch', v_mobile_match);
end
$$;

revoke all on function public.operator_account_lookup(text, text, uuid) from public, anon, authenticated;
grant execute on function public.operator_account_lookup(text, text, uuid) to service_role;
