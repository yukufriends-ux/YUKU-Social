# YUKU Social — Implementation Status

## What this update does
- Carries the foundation SQL migration into the original application project.
- Adds a Supabase browser client configured only with public URL/anon key.
- Adds Supabase Auth helper functions for password sign-in, sign-up and sign-out.
- Adds a visible demo warning in development.
- Adds a fail-closed production screen. A production build will not expose the local-only prototype unless `VITE_YUKU_PRODUCTION_UNLOCK=verified` is set deliberately.

## Important: this is not a completed production integration
The existing `src/App.tsx` and its feature components still use local state/localStorage for core application workflows. The new Supabase helpers are not yet connected to the existing AuthScreen and data flows. The production lock is therefore intentionally active by default.

Do not set `VITE_YUKU_PRODUCTION_UNLOCK=verified` yet. Doing so would bypass a safety lock, not complete the missing integration.

## Required external setup
1. Create a Supabase project and configure Auth email confirmation, redirect URLs, SMTP, backups and region.
2. Review and apply `supabase/migrations/202612250001_foundation.sql` to a disposable staging project first.
3. Add the Supabase project URL and public anon/publishable key to local environment.
4. Wire AuthScreen to `src/lib/auth.ts`, subscribe to auth state changes, and load the authenticated profile from Postgres.
5. Replace every local-only read/write for profiles, bookings, chat, KYC, merchant, wallet and admin with authorized server operations.
6. Implement trusted server-side functions for booking locks, payment webhook verification, ledger postings, escrow release/refund and payout.
7. Test RLS using separate customer, partner, merchant, staff, admin and anonymous accounts.
8. Run build, typecheck, unit/integration/E2E, webhook sandbox and security tests before removing the production lock.

## Non-negotiable security rules
- Never expose a Supabase service-role key or payment secret in frontend environment variables.
- Never let a browser write wallet balance or ledger rows directly.
- Never accept payment status from a browser callback; verify provider-signed webhooks server-side and enforce idempotency.
- Never store raw NIK or KTP/selfie data in localStorage.
- Never use a frontend PIN as an admin security boundary.
- Treat all seed profiles, ratings, balances, bank details and transaction records as demo-only.
