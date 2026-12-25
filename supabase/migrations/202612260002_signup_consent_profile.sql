-- Record the signup self-attestation and policy version in the profile row.
-- The auth trigger runs for both immediate sessions and email-confirmation signups.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  accepted boolean := coalesce((metadata ->> 'is_adult_confirmed')::boolean, false);
  accepted_policy text := nullif(metadata ->> 'policy_version', '');
begin
  insert into public.profiles (
    id, full_name, phone, city, is_adult_confirmed, policy_version, policy_accepted_at
  )
  values (
    new.id,
    coalesce(nullif(metadata ->> 'full_name', ''), ''),
    coalesce(new.phone, nullif(metadata ->> 'phone', '')),
    nullif(metadata ->> 'city', ''),
    accepted,
    case when accepted then accepted_policy else null end,
    case when accepted and accepted_policy is not null then now() else null end
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict do nothing;

  return new;
end;
$$;
