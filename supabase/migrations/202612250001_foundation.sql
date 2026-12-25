-- YUKU Social — Foundation schema
-- Apply with Supabase CLI or SQL Editor. Never expose service_role keys in the client.
create extension if not exists pgcrypto;

create type public.app_role as enum ('customer','partner','merchant','admin','super_admin');
create type public.partner_kind as enum ('companion','professional','both');
create type public.booking_status as enum ('pending','accepted','in_progress','completed','cancelled','disputed');
create type public.escrow_status as enum ('not_funded','held','released','refunded','frozen');
create type public.payment_status as enum ('pending','paid','failed','expired','refunded');
create type public.kyc_status as enum ('not_submitted','pending','approved','rejected');
create type public.dispute_status as enum ('open','under_review','resolved_customer','resolved_partner','closed');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  city text,
  avatar_url text,
  birth_date date,
  is_adult_confirmed boolean not null default false,
  policy_version text,
  policy_accepted_at timestamptz,
  account_status text not null default 'active' check (account_status in ('active','limited','suspended','deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() and new.account_status <> old.account_status then
    raise exception 'Account status can only be changed by YUKU staff';
  end if;
  return new;
end; $$;
create trigger guard_profile_update before update on public.profiles for each row execute function public.guard_profile_update();

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.has_role(required_role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = required_role)
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','super_admin'))
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.phone)
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'customer') on conflict do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.partner_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  partner_kind public.partner_kind not null default 'companion',
  display_name text not null,
  headline text,
  bio text,
  city text not null,
  verification_status public.kyc_status not null default 'not_submitted',
  is_published boolean not null default false,
  is_accepting_orders boolean not null default false,
  average_rating numeric(3,2) not null default 0 check (average_rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger partner_profiles_updated_at before update on public.partner_profiles for each row execute function public.set_updated_at();
create or replace function public.guard_partner_profile_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id <> auth.uid() then raise exception 'Invalid partner owner'; end if;
  new.verification_status := 'not_submitted';
  new.is_published := false;
  new.average_rating := 0;
  new.review_count := 0;
  return new;
end; $$;
create trigger guard_partner_profile_insert before insert on public.partner_profiles for each row execute function public.guard_partner_profile_insert();

create table public.services (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partner_profiles(id) on delete cascade,
  title text not null,
  description text,
  category text not null,
  rate_amount bigint not null check (rate_amount > 0),
  rate_unit text not null check (rate_unit in ('hour','project','session','day')),
  currency char(3) not null default 'IDR',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_partner_active_idx on public.services(partner_id,is_active);
create trigger services_updated_at before update on public.services for each row execute function public.set_updated_at();

create table public.partner_availability (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partner_profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_available boolean not null default true,
  check (ends_at > starts_at),
  created_at timestamptz not null default now()
);
create index partner_availability_range_idx on public.partner_availability(partner_id,starts_at,ends_at);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  customer_id uuid not null references public.profiles(id),
  partner_id uuid not null references public.partner_profiles(id),
  service_id uuid references public.services(id) on delete set null,
  service_title text not null,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  location_text text not null,
  customer_note text,
  subtotal_amount bigint not null check (subtotal_amount >= 0),
  platform_fee bigint not null default 0 check (platform_fee >= 0),
  total_amount bigint not null check (total_amount >= 0),
  currency char(3) not null default 'IDR',
  status public.booking_status not null default 'pending',
  escrow_state public.escrow_status not null default 'not_funded',
  customer_checkin_at timestamptz,
  partner_checkin_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start),
  check (total_amount = subtotal_amount + platform_fee)
);
create index bookings_customer_idx on public.bookings(customer_id,created_at desc);
create index bookings_partner_idx on public.bookings(partner_id,created_at desc);
create index bookings_status_idx on public.bookings(status,scheduled_start);
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id),
  user_id uuid not null references public.profiles(id),
  provider text not null,
  provider_reference text unique,
  transaction_type text not null check (transaction_type in ('booking_payment','wallet_topup','refund','payout')),
  amount bigint not null check (amount > 0),
  currency char(3) not null default 'IDR',
  status public.payment_status not null default 'pending',
  idempotency_key text unique,
  provider_payload jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_transactions_user_idx on public.payment_transactions(user_id,created_at desc);
create trigger payment_transactions_updated_at before update on public.payment_transactions for each row execute function public.set_updated_at();

create table public.wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id),
  currency char(3) not null default 'IDR',
  available_balance bigint not null default 0 check (available_balance >= 0),
  held_balance bigint not null default 0 check (held_balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.wallet_accounts(id),
  booking_id uuid references public.bookings(id),
  payment_id uuid references public.payment_transactions(id),
  entry_type text not null check (entry_type in ('topup','booking_hold','escrow_release','refund','payout','fee','adjustment')),
  direction text not null check (direction in ('credit','debit')),
  amount bigint not null check (amount > 0),
  currency char(3) not null default 'IDR',
  description text not null,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);
create index wallet_ledger_wallet_idx on public.wallet_ledger(wallet_id,created_at desc);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id),
  opened_by uuid not null references public.profiles(id),
  reason text not null,
  details text,
  status public.dispute_status not null default 'open',
  resolution_note text,
  resolved_by uuid references public.profiles(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger disputes_updated_at before update on public.disputes for each row execute function public.set_updated_at();

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id),
  customer_id uuid not null references public.profiles(id),
  partner_id uuid not null references public.partner_profiles(id),
  rating smallint not null check (rating between 1 and 5),
  review_text text,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id),
  customer_id uuid not null references public.profiles(id),
  partner_user_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (booking_id,customer_id,partner_user_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (length(body) between 1 and 5000),
  attachment_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_conversation_idx on public.messages(conversation_id,created_at);

create table public.kyc_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  legal_name text not null,
  nik_encrypted text not null,
  ktp_object_path text not null,
  selfie_object_path text not null,
  status public.kyc_status not null default 'pending',
  reviewer_id uuid references public.profiles(id),
  reviewer_note text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index kyc_submissions_status_idx on public.kyc_submissions(status,submitted_at);

create table public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  reported_user_id uuid references public.profiles(id),
  booking_id uuid references public.bookings(id),
  category text not null,
  details text not null,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'general',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id,created_at desc);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Guard sensitive state transitions even if broad table grants are configured later.
create or replace function public.guard_partner_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then
    if new.user_id <> old.user_id
      or new.verification_status <> old.verification_status
      or new.is_published <> old.is_published
      or new.average_rating <> old.average_rating
      or new.review_count <> old.review_count then
      raise exception 'Protected partner fields can only be changed by YUKU staff';
    end if;
  end if;
  return new;
end; $$;
create trigger guard_partner_profile_update before update on public.partner_profiles for each row execute function public.guard_partner_profile_update();

create or replace function public.guard_booking_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.customer_id <> auth.uid() then raise exception 'Invalid booking owner'; end if;
  new.status := 'pending';
  new.escrow_state := 'not_funded';
  new.platform_fee := greatest(new.platform_fee, 0);
  return new;
end; $$;
create trigger guard_booking_insert before insert on public.bookings for each row execute function public.guard_booking_insert();

create or replace function public.guard_kyc_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id <> auth.uid() then raise exception 'Invalid KYC owner'; end if;
  new.status := 'pending';
  new.reviewer_id := null;
  new.reviewer_note := null;
  new.reviewed_at := null;
  return new;
end; $$;
create trigger guard_kyc_insert before insert on public.kyc_submissions for each row execute function public.guard_kyc_insert();

create or replace function public.guard_report_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.reporter_id <> auth.uid() then raise exception 'Invalid report owner'; end if;
  new.status := 'open';
  return new;
end; $$;
create trigger guard_report_insert before insert on public.user_reports for each row execute function public.guard_report_insert();

create or replace function public.guard_dispute_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.opened_by <> auth.uid() then raise exception 'Invalid dispute owner'; end if;
  new.status := 'open';
  new.resolution_note := null;
  new.resolved_by := null;
  new.resolved_at := null;
  return new;
end; $$;
create trigger guard_dispute_insert before insert on public.disputes for each row execute function public.guard_dispute_insert();

create or replace function public.guard_review_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare booking_partner_user uuid;
begin
  if new.customer_id <> auth.uid() then raise exception 'Invalid review owner'; end if;
  select p.user_id into booking_partner_user
  from public.bookings b join public.partner_profiles p on p.id = b.partner_id
  where b.id = new.booking_id and b.customer_id = auth.uid() and b.status = 'completed';
  if booking_partner_user is null or not exists (select 1 from public.bookings b where b.id = new.booking_id and b.partner_id = new.partner_id) then
    raise exception 'Review must belong to a completed booking';
  end if;
  return new;
end; $$;
create trigger guard_review_insert before insert on public.reviews for each row execute function public.guard_review_insert();

-- RLS is enabled everywhere. Privileged financial/KYC mutations must run server-side.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.partner_profiles enable row level security;
alter table public.services enable row level security;
alter table public.partner_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.disputes enable row level security;
alter table public.reviews enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.kyc_submissions enable row level security;
alter table public.user_reports enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

create policy "users view own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "staff manage profiles" on public.profiles for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy "users view own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_staff());

create policy "published partners visible" on public.partner_profiles for select to anon,authenticated using (is_published = true or user_id = auth.uid() or public.is_staff());
create policy "users create own partner profile" on public.partner_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "partners update own profile" on public.partner_profiles for update to authenticated using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());

create policy "active services visible" on public.services for select to anon,authenticated using ((is_active = true and exists (select 1 from public.partner_profiles p where p.id = partner_id and p.is_published = true and p.verification_status = 'approved')) or exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff());
create policy "partner manages own services" on public.services for all to authenticated using (exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff()) with check (exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff());

create policy "availability visible" on public.partner_availability for select to anon,authenticated using ((is_available = true and exists (select 1 from public.partner_profiles p where p.id = partner_id and p.is_published = true and p.verification_status = 'approved')) or exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff());
create policy "partner manages availability" on public.partner_availability for all to authenticated using (exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff()) with check (exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff());

create policy "booking participants view" on public.bookings for select to authenticated using (customer_id = auth.uid() or exists (select 1 from public.partner_profiles p where p.id = partner_id and p.user_id = auth.uid()) or public.is_staff());
-- Booking creation is server-controlled so availability, price, and escrow invariants are checked atomically.
-- Booking state and financial fields are server-controlled; no direct client UPDATE policy is granted.

create policy "users view own payment records" on public.payment_transactions for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy "users view own wallet" on public.wallet_accounts for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy "users view own ledger" on public.wallet_ledger for select to authenticated using (exists (select 1 from public.wallet_accounts w where w.id = wallet_id and w.user_id = auth.uid()) or public.is_staff());

create policy "dispute participants view" on public.disputes for select to authenticated using (opened_by = auth.uid() or exists (select 1 from public.bookings b join public.partner_profiles p on p.id = b.partner_id where b.id = booking_id and p.user_id = auth.uid()) or public.is_staff());
create policy "booking customer opens dispute" on public.disputes for insert to authenticated with check (opened_by = auth.uid() and exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid()));

create policy "reviews public read" on public.reviews for select to anon,authenticated using (true);
create policy "customer reviews completed booking" on public.reviews for insert to authenticated with check (customer_id = auth.uid() and exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = auth.uid() and b.status = 'completed'));

create policy "conversation participants view" on public.conversations for select to authenticated using (customer_id = auth.uid() or partner_user_id = auth.uid() or public.is_staff());
create policy "customer creates conversation" on public.conversations for insert to authenticated with check (customer_id = auth.uid());
create policy "message participants view" on public.messages for select to authenticated using (exists (select 1 from public.conversations c where c.id = conversation_id and (c.customer_id = auth.uid() or c.partner_user_id = auth.uid())) or public.is_staff());
create policy "participants send message" on public.messages for insert to authenticated with check (sender_id = auth.uid() and exists (select 1 from public.conversations c where c.id = conversation_id and (c.customer_id = auth.uid() or c.partner_user_id = auth.uid())));

create policy "user views own KYC status" on public.kyc_submissions for select to authenticated using (user_id = auth.uid() or public.is_staff());
-- KYC submissions are created by a trusted backend after encrypting NIK and validating private object paths.
create policy "reporter and staff view reports" on public.user_reports for select to authenticated using (reporter_id = auth.uid() or public.is_staff());
create policy "user creates report" on public.user_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "user views own notifications" on public.notifications for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy "user marks own notifications read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "staff views audit logs" on public.audit_logs for select to authenticated using (public.is_staff());

-- Private bucket: object paths must begin with the authenticated user's UUID.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('yuku-private','yuku-private',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
create policy "users upload into own private folder" on storage.objects for insert to authenticated with check (bucket_id = 'yuku-private' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "users read own private files" on storage.objects for select to authenticated using (bucket_id = 'yuku-private' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
create policy "users delete own private files" on storage.objects for delete to authenticated using (bucket_id = 'yuku-private' and (storage.foldername(name))[1] = auth.uid()::text);

-- Important: do not add client-side UPDATE/INSERT policies to wallet, ledger, payment, roles, or audit tables.
-- Those writes belong in trusted server functions after payment-provider webhook signature verification.
