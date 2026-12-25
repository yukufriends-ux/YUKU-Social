-- YUKU Social: restrict SECURITY DEFINER helpers to trusted invocation paths.
-- Trigger functions are invoked by PostgreSQL triggers and do not need API EXECUTE grants.
-- has_role/is_staff remain callable by authenticated users because RLS policies use them.
begin;

alter function public.set_updated_at() set search_path = public;

revoke execute on function public.guard_booking_insert() from public, anon, authenticated;
revoke execute on function public.guard_dispute_insert() from public, anon, authenticated;
revoke execute on function public.guard_kyc_insert() from public, anon, authenticated;
revoke execute on function public.guard_partner_profile_insert() from public, anon, authenticated;
revoke execute on function public.guard_partner_profile_update() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
revoke execute on function public.guard_report_insert() from public, anon, authenticated;
revoke execute on function public.guard_review_insert() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

revoke execute on function public.has_role(public.app_role) from public, anon, authenticated;
revoke execute on function public.is_staff() from public, anon, authenticated;
grant execute on function public.has_role(public.app_role) to authenticated;
grant execute on function public.is_staff() to authenticated;

commit;
