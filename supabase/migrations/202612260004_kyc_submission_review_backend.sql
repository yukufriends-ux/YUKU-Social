-- YUKU KYC submission and review backend.
-- NIK is encrypted server-side with a key stored in Supabase Vault.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

do $$
begin
  if not exists (
    select 1 from vault.secrets where name = 'yuku_kyc_nik_encryption_key'
  ) then
    perform vault.create_secret(
      encode(gen_random_bytes(32), 'hex'),
      'yuku_kyc_nik_encryption_key',
      'Encryption key for NIK values in YUKU KYC submissions'
    );
  end if;
end
$$;

drop policy if exists "user views own KYC status" on public.kyc_submissions;
create policy "owner or super admin views KYC"
on public.kyc_submissions
for select
to authenticated
using (
  user_id = (select auth.uid())
  or (select public.has_role('super_admin'::public.app_role))
);
grant select on public.kyc_submissions to authenticated;

create unique index if not exists kyc_one_pending_per_user
on public.kyc_submissions(user_id)
where status = 'pending';

create or replace function private.submit_kyc(
  p_submission_id uuid,
  p_legal_name text,
  p_nik text,
  p_ktp_object_path text,
  p_selfie_object_path text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_user_id uuid := auth.uid();
  v_key text;
  v_ciphertext text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_submission_id is null then raise exception 'Submission ID is required'; end if;
  if p_legal_name is null or length(btrim(p_legal_name)) not between 2 and 120 then
    raise exception 'Legal name must be between 2 and 120 characters';
  end if;
  if p_nik is null or p_nik !~ '^[0-9]{16}$' then
    raise exception 'NIK must contain exactly 16 digits';
  end if;
  if p_ktp_object_path is null
     or p_ktp_object_path !~ ('^' || v_user_id::text || '/[0-9a-fA-F-]{36}/ktp\.(jpg|jpeg|png|webp)$') then
    raise exception 'Invalid KTP object path';
  end if;
  if p_selfie_object_path is null
     or p_selfie_object_path !~ ('^' || v_user_id::text || '/[0-9a-fA-F-]{36}/selfie\.(jpg|jpeg|png|webp)$') then
    raise exception 'Invalid selfie object path';
  end if;
  if split_part(p_ktp_object_path, '/', 2) <> split_part(p_selfie_object_path, '/', 2) then
    raise exception 'KYC files must belong to the same submission';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'yuku-kyc-private' and o.name = p_ktp_object_path
      and o.owner_id = v_user_id::text
  ) or not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'yuku-kyc-private' and o.name = p_selfie_object_path
      and o.owner_id = v_user_id::text
  ) then
    raise exception 'KYC documents must be uploaded by the signed-in user first';
  end if;

  select decrypted_secret into v_key
  from vault.decrypted_secrets
  where name = 'yuku_kyc_nik_encryption_key'
  limit 1;
  if v_key is null then raise exception 'KYC encryption key is not configured'; end if;

  v_ciphertext := encode(
    public.pgp_sym_encrypt(p_nik, v_key, 'cipher-algo=aes256,compress-algo=0'),
    'base64'
  );

  insert into public.kyc_submissions (
    id, user_id, legal_name, nik_encrypted,
    ktp_object_path, selfie_object_path, status
  ) values (
    p_submission_id, v_user_id, btrim(p_legal_name), v_ciphertext,
    p_ktp_object_path, p_selfie_object_path, 'pending'
  );

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (v_user_id, 'kyc.submitted', 'kyc_submission', p_submission_id,
          jsonb_build_object('status', 'pending'));

  return jsonb_build_object('id', p_submission_id, 'status', 'pending');
end;
$function$;

revoke all on function private.submit_kyc(uuid,text,text,text,text) from public, anon;
grant execute on function private.submit_kyc(uuid,text,text,text,text) to authenticated;

create or replace function public.submit_kyc(
  p_submission_id uuid,
  p_legal_name text,
  p_nik text,
  p_ktp_object_path text,
  p_selfie_object_path text
)
returns jsonb
language sql
security invoker
set search_path = pg_catalog
as $function$
  select private.submit_kyc(
    p_submission_id, p_legal_name, p_nik,
    p_ktp_object_path, p_selfie_object_path
  );
$function$;
revoke all on function public.submit_kyc(uuid,text,text,text,text) from public, anon;
grant execute on function public.submit_kyc(uuid,text,text,text,text) to authenticated;

create or replace function private.review_kyc_submission(
  p_submission_id uuid,
  p_decision public.kyc_status,
  p_reviewer_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_actor_id uuid := auth.uid();
  v_user_id uuid;
  v_status public.kyc_status;
  v_note text := nullif(btrim(p_reviewer_note), '');
begin
  if v_actor_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not public.has_role('super_admin'::public.app_role) then
    raise exception 'Super Admin permission required' using errcode = '42501';
  end if;
  if p_decision not in ('approved'::public.kyc_status, 'rejected'::public.kyc_status) then
    raise exception 'Decision must be approved or rejected';
  end if;
  if v_note is not null and length(v_note) > 1000 then
    raise exception 'Reviewer note must not exceed 1000 characters';
  end if;

  select user_id, status into v_user_id, v_status
  from public.kyc_submissions where id = p_submission_id for update;
  if v_user_id is null then raise exception 'KYC submission not found'; end if;
  if v_status <> 'pending'::public.kyc_status then
    raise exception 'Only pending KYC submissions can be reviewed';
  end if;

  update public.kyc_submissions
  set status = p_decision, reviewer_id = v_actor_id,
      reviewer_note = v_note, reviewed_at = now()
  where id = p_submission_id;

  update public.partner_profiles
  set verification_status = p_decision,
      is_published = false,
      is_accepting_orders = false
  where user_id = v_user_id;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (
    v_actor_id,
    case when p_decision = 'approved'::public.kyc_status then 'kyc.approved' else 'kyc.rejected' end,
    'kyc_submission', p_submission_id,
    jsonb_build_object('status', p_decision, 'reviewer_note', v_note)
  );

  return jsonb_build_object('id', p_submission_id, 'status', p_decision);
end;
$function$;
revoke all on function private.review_kyc_submission(uuid,public.kyc_status,text) from public, anon;
grant execute on function private.review_kyc_submission(uuid,public.kyc_status,text) to authenticated;

create or replace function public.review_kyc_submission(
  p_submission_id uuid,
  p_decision public.kyc_status,
  p_reviewer_note text default null
)
returns jsonb
language sql
security invoker
set search_path = pg_catalog
as $function$
  select private.review_kyc_submission(p_submission_id, p_decision, p_reviewer_note);
$function$;
revoke all on function public.review_kyc_submission(uuid,public.kyc_status,text) from public, anon;
grant execute on function public.review_kyc_submission(uuid,public.kyc_status,text) to authenticated;

grant select on public.audit_logs to authenticated;

commit;
