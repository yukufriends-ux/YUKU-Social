-- Keep SECURITY DEFINER role lookups outside the exposed public API schema.
begin;

create or replace function private.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $function$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = required_role
  );
$function$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $function$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role in ('admin'::public.app_role, 'super_admin'::public.app_role)
  );
$function$;

revoke all on function private.has_role(public.app_role) from public, anon;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.has_role(public.app_role) to authenticated;
grant execute on function private.is_staff() to authenticated;

create or replace function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $function$
  select private.has_role(required_role);
$function$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $function$
  select private.is_staff();
$function$;

revoke all on function public.has_role(public.app_role) from public, anon;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.has_role(public.app_role) to authenticated;
grant execute on function public.is_staff() to authenticated;

commit;
