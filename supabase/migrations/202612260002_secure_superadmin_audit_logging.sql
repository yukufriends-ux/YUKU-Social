-- Persist Superadmin audit events with row-level authorization.
-- The caller cannot choose actor_id; the authenticated UID is always recorded.
begin;

create policy "super admins insert own audit logs"
on public.audit_logs
for insert
to authenticated
with check (
  actor_id = (select auth.uid())
  and public.has_role('super_admin')
);

grant insert on public.audit_logs to authenticated;

create or replace function public.write_admin_audit_log(
  p_action text,
  p_entity_type text,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.has_role('super_admin') then
    raise exception 'super_admin_required' using errcode = '42501';
  end if;

  if p_action is null or length(trim(p_action)) = 0
     or length(p_action) > 160
     or p_entity_type is null or length(trim(p_entity_type)) = 0
     or length(p_entity_type) > 80 then
    raise exception 'invalid_audit_payload' using errcode = '22023';
  end if;

  insert into public.audit_logs(actor_id, action, entity_type, metadata)
  values (
    auth.uid(),
    trim(p_action),
    trim(p_entity_type),
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.write_admin_audit_log(text, text, jsonb) from public, anon;
grant execute on function public.write_admin_audit_log(text, text, jsonb) to authenticated;

commit;
