# YUKU Social — Production Readiness & Setup

## What this package currently is
The supplied ZIP is a frontend prototype. It contains a large React/Vite application and local browser persistence. It does **not** contain a deployed backend, Supabase project credentials, payment gateway credentials, or verified production authentication. The current login, admin PIN, wallet, escrow, KYC and payment flows must be treated as demo-only until moved behind trusted server-side services.

## Foundation added
- `supabase/migrations/202612250001_foundation.sql`: PostgreSQL schema for profiles, roles, partner profiles, services, availability, bookings, payment transactions, wallet accounts and immutable ledger entries, disputes, reviews, conversations/messages, KYC submissions, reports, notifications, audit logs, RLS, and a private file bucket.
- `.env.example`: public frontend configuration placeholders only. Never put a Supabase `service_role` key or payment secret in a `VITE_` variable.

## Apply the database
1. Create or select the YUKU Supabase project.
2. Open **SQL Editor** and run `supabase/migrations/202612250001_foundation.sql` once, or use Supabase CLI migrations.
3. Confirm tables and RLS policies exist. Keep the `yuku-private` storage bucket private.
4. Create the first administrator using a trusted server-side procedure / SQL executed by the project owner. Never allow a normal client to insert its own `admin` or `super_admin` role.
5. Configure Auth email/phone confirmation, password policy, redirect URLs, and rate limits in Supabase Auth.

## Environment variables
Copy `.env.example` to `.env.local` and fill in the Supabase Project URL and anon/publishable key. The anon key is intended for browser use with RLS enabled. The service-role key belongs only in a private backend environment and must never be committed or shipped to the browser.

## Required implementation before launch
1. Replace the current `localStorage` application state with Supabase-backed repositories and authenticated sessions. Do not sync the whole existing state blob to one table.
2. Remove demo identity defaults and demo login behavior. Login and registration must call Supabase Auth; verify email/phone as required.
3. Remove the hard-coded Super Admin PIN (`2026`) and client-side admin authorization. Enforce roles and permissions on the server/database.
4. Implement booking state transitions in server-side functions with conflict/availability checks and idempotency.
5. Implement payment creation and signed provider webhooks. Never mark an order paid based only on a browser callback or uploaded receipt.
6. Make wallet balances derived from a double-entry/append-only ledger. No direct client writes to balances or ledger entries.
7. Implement escrow hold/release/refund and payout only through trusted server transactions; reconcile against payment-provider settlements.
8. Encrypt NIK and restrict KYC files. Keep KTP/selfie in private storage; use short-lived signed URLs and audited staff access. Define retention/deletion policy.
9. Add abuse prevention: report/block, moderation queue, rate limits, chat safety, emergency workflow, and clear offline-meeting guidance.
10. Add automated tests, backups, monitoring, error tracking, privacy/terms review, and incident response before public launch.

## Important migration caveat
This migration is the database foundation, not a finished production integration. RLS policies are a first security boundary and must be reviewed with the actual application flows. Sensitive writes (payments, wallet, escrow, payouts, admin role assignment, KYC decisions) must be implemented in trusted server-side functions with authorization, idempotency, and audit logging. Do not use demo balances or seed users as real customer data.

## Current frontend risk areas found in the supplied source
- `src/App.tsx` initializes a default logged-in demo profile and stores broad application state in `localStorage`.
- `src/App.tsx` persists `adminPin` in browser storage and defaults it to `2026`.
- `src/components/AdminPanel.tsx` displays the preview PIN in the UI and validates it client-side.
- `src/components/AuthScreen.tsx` validates form fields locally; the parent callbacks do not authenticate against a backend.
- Wallet, escrow, top-up and KYC interfaces are present, but the ZIP does not include a payment backend or trusted transaction service.

These flows must remain in demo/staging only until replaced and tested.
