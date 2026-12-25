# Deployment security baseline

Apply these headers at the hosting layer (adjust CSP sources to actual providers):
- `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: start with a report-only policy; enumerate exact script/connect/image/storage origins, then enforce after testing.

Also configure:
- TLS only, secure cookies, auth redirect allowlist, SMTP, rate limits and abuse monitoring.
- Separate dev/staging/production Supabase projects.
- Daily backups and a tested restore process.
- No service-role key in browser bundles or Git history.
- Centralized error monitoring with sensitive fields redacted.
