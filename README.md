# YUKU Social

React + Vite + TypeScript application for the YUKU Social companion and professional services marketplace.

## Development
1. Install Node.js 22 or later.
2. Copy `.env.example` to `.env.local` and configure Supabase public URL and anon/publishable key for future integration.
3. Install dependencies: `npm install`
4. Run: `npm run dev`

## Scripts
- `npm run dev` — local development server
- `npm run build` — production build (shows a production lock until integration is verified)
- `npm run typecheck` — TypeScript validation

## Current status
This codebase is a feature-rich frontend prototype. Local demo workflows are not real authentication, booking, payment, escrow, payout or KYC processing. See:
- `docs/IMPLEMENTATION_STATUS.md`
- `docs/PRODUCTION_READINESS.md`
- `supabase/migrations/202612250001_foundation.sql`

**Do not deploy as a live marketplace or accept real money / identity documents until all P0/P1 requirements and tests are complete.**


## Supabase configuration

This package includes a local `.env.local` populated with the Project URL and public publishable key supplied for setup. The publishable key is intended for browser use; never add a Supabase secret/service-role key to any `VITE_*` variable. The `.env.local` file is ignored by Git. The existing app is still in demo mode until AuthScreen and the data workflows are fully integrated and tested. Do not set `VITE_YUKU_PRODUCTION_UNLOCK=verified`.
