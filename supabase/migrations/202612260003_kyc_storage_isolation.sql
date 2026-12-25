-- YUKU KYC document storage isolation.
-- Dedicated private bucket: KYC objects are isolated from general private uploads.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'yuku-kyc-private',
  'yuku-kyc-private',
  false,
  10485760,
  array['image/jpeg','image/png','image/webp','application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kyc owner uploads own documents" on storage.objects;
create policy "kyc owner uploads own documents"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'yuku-kyc-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "kyc owner reads own documents" on storage.objects;
create policy "kyc owner reads own documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'yuku-kyc-private'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "super admins read kyc documents" on storage.objects;
create policy "super admins read kyc documents"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'yuku-kyc-private'
  and (select public.has_role('super_admin'::public.app_role))
);

commit;
