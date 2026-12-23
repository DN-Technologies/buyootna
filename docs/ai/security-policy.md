# Security Policy

Read this for anything touching auth, permissions, PII, the admin module,
third-party integrations (Twilio, Sentry, S3, Mapbox), or direct database
access.

## Authentication

- Passport JWT strategy (`AuthGuard('jwt')`) for authenticated routes,
  Local strategy for login, Twilio SMS OTP for phone verification.
- **`JWT_SECRET` is per server and required.** It signs logins,
  password-reset tokens, reactivation tickets and chat connections, and is
  read only through `jwtSecret()` (`src/core/utils/jwt-secret.ts`). Every
  server sets its own long random value in `apps/api/.env`; the development
  and production servers never share one. In production the API refuses to
  start without it (or with fewer than 32 characters). Don't add a fallback
  value: production ran for weeks on a fixed string from this repo, so
  anyone who knew it could sign in as any user (found and rotated
  2026-11-04).
- **OTP rate limiting**: `OtpRateLimiterService` is checked via
  `OtpRateLimitGuard` on the request path. **Recording a successful send
  (`recordRequest`) is the responsibility of the specific caller that
  knows the correct guard-matching key — never `TwilioService.
  sendVerification()` itself.** This repo shipped a bug where
  `sendVerification` recorded its own request, causing every caller to
  double/triple-count and escalate the cooldown incorrectly; it was fixed
  by moving `recordRequest` into each caller. Don't reintroduce recording
  inside the shared send method.

## API documentation exposure

- Swagger UI (`/docs`, `/api/docs`) is protected by HTTP Basic Auth in
  `createSwaggerAuthMiddleware` (`apps/api/src/core/swagger/
  swagger-auth.middleware.ts`), controlled by `SWAGGER_USER`/
  `SWAGGER_PASSWORD` env vars (with hardcoded defaults if unset). Treat
  these as real credentials — don't disable the guard or weaken it without
  checking with the user first.

## Admin module

`apps/api/src/features/admin/` is RBAC-relevant — anything touching it
(new endpoints, permission checks, the web admin portal at
`apps/web/admin`) is a security-sensitive change, not a routine feature
change. Flag it explicitly and be conservative about scope.

### Roles and permissions (since `feat/admin-roles-audit`)

- `isAdmin` still means "may enter the admin at all"; what an admin may do
  is the union of their roles (`AdminRole`, `AdminRoleAssignment`). The
  permission keys are a fixed list in
  `src/features/admin/access/admin-permissions.ts`; a key in a role that
  isn't in that list grants nothing.
- Every `/admin` controller uses `AdminApi()`, which runs
  `AdminPermissionsGuard` after `AdminGuard`. Every route names its
  permission with `@RequirePermission(...)` (or `@AdminSelf()` for the
  admin's own data); an untagged route is refused, and
  `admin-route-permissions.spec.ts` fails on it, wherever the controller is
  registered. Never add an `/admin` route without a permission.
- Only an Owner assigns roles, the last Owner can't be removed, and every
  change is audited in the same transaction. The migration made every
  existing admin Owner (provisional until the owner settles decision D2);
  an account made admin later has no role until an Owner gives one.
- Emergency switch: `ADMIN_PERMISSIONS_ENFORCED=false` in the server's
  `apps/api/.env` lets any admin through tagged routes, as before roles.
  For a lock-out only; turn it back off at once.
- The portal hides what a role can't use; that's never the check.

### Admin sign-in: 2-step and the portal session (since `feat/admin-two-step`)

- The portal never keeps the app's 7-day token: after the password it calls
  `POST /admin/session` and stores the 8-hour portal token it gets back
  (`portal: 'admin'` and `twoStep` claims, same `sid`, so removing the
  session from «الأجهزة» still ends it). `AdminGuard` refuses any other
  token on `/admin` with 401 `ADMIN_SESSION_REQUIRED`; only the session
  route (`@AdminPortalEntry()`) takes the app's token. App sign-ins keep
  their 7 days.
- 2-step is an authenticator app (TOTP, RFC 6238, `two-step/totp.ts`, no
  library). The secret is AES-256-GCM encrypted with a key from
  `ADMIN_TWO_STEP_KEY`, or derived from `JWT_SECRET` when that isn't set:
  changing either makes every admin set 2-step up again. 10 backup codes,
  stored as SHA-256 hashes, each usable once. 5 wrong codes lock it for 15
  minutes; a code can't be reused.
- Optional until `ADMIN_TWO_STEP_REQUIRED_FROM` (ISO date in the server's
  `apps/api/.env`; unset = never required). From then on, a portal token
  without 2-step only reaches the routes marked `@AllowedBeforeTwoStep()`
  (set-up, status, `/admin/me`): 403 `ADMIN_TWO_STEP_REQUIRED` elsewhere.
  Every admin, Owners included (owner, 2026-12-21).
- Recovery: an Owner resets another admin's 2-step
  (`DELETE /admin/team/:userId/two-step`, audited with the reason). If the
  only Owner loses phone and codes:
  `apps/api/prisma/manual-scripts/reset_admin_two_step.sql` on the server
  (also writes a SYSTEM audit entry).
- Emergency switch: `ADMIN_PORTAL_SESSION_REQUIRED=false` lets the app's
  token open `/admin` again (and skips the 2-step requirement). For a
  lock-out only; turn it back off at once.

### Admin exports (since `feat/admin-safe-exports`)

- Every CSV cell goes through `csvCell` (API:
  `services/dashboard/csv-cell.ts`; portal: `apps/web/admin/src/lib/csv.ts`,
  same rule): text starting with `= + - @`, tab or CR gets a leading `'`.
  Don't build a CSV by joining strings.
- Account data leaves the server only through `GET /admin/users/export`
  (`users.export`, audited `USERS_EXPORTED` with filters and row count),
  including the rows ticked in the table (`ids`). A synchronous export is at
  most 5,000 rows (`EXPORT_MAX_ROWS`); more is refused with
  `EXPORT_TOO_LARGE`, never cut short. List pages are at most 100 rows.

### The admin audit log (`AdminAuditEvent`)

- Append-only: database triggers refuse UPDATE, DELETE and TRUNCATE, and
  set `seq`, `at`, `prevHash` and `hash` (SHA-256 chain) on insert.
  `admin_audit_verify()` / `GET /admin/audit/verify` check the chain. No
  foreign keys, so deleting a user deletes nothing from it. Don't disable
  the triggers, and don't add a code path that edits or deletes rows.
- The database role the app uses owns the table, so it could still drop the
  triggers; the chain makes such an edit visible, it doesn't prevent it.
  Removing the newest rows isn't detectable by the chain alone.
- Write sensitive actions with `AdminAuditLogService.record(params, tx)`
  in the action's transaction (no entry, no change). `log()` is for actions
  already done; its failures go to the error log and Sentry, never silent.
- Keep PII out of entries about deleted accounts (the log can't be edited).
- The testing portal's wipe keeps `AdminRole` and `AdminAuditEvent`.

### Moderation (App Store Guideline 1.2)

Reports and blocks are a 24-hour commitment to Apple: every new report
(account, story, reel, reel comment, listing, review) and every new block emails
`MODERATION_ALERT_EMAIL` (set in the server's `apps/api/.env`;
comma-separated for several people). Someone must watch that inbox every
day. Acting on a report is admin › البلاغات › «حذف المحتوى وإيقاف الحساب»
(`POST /admin/reports/:id/enforce`): it removes the listing, review, story, reel or
reel comment, suspends the account that posted it and resolves the report. Keep
`apps/api/src/core/content-filter/banned-words.ts` to unambiguous words:
a false positive refuses a real listing.

### Reel files are public on purpose

`reels/` (`REELS_S3_PREFIX`) isn't in the bucket policy's private list, unlike
`chat/`, `stories/` and `backups/`: reels are marketing content, and stable
links let phones cache them. A file can be read for up to about 35 minutes
before it passes the publish checks: keys are unguessable, the signed type
only allows MP4 and JPEG, only approved publishers can upload, and refused
files are deleted at once. Never put private media under this prefix.

`ReelsCleanupService.reconcile` deletes files no reel row accounts for, so it
runs only with `NODE_ENV=production`. A development API must set its own
`REELS_S3_PREFIX` (`reels-dev/`), because it may use production's bucket.

## Database access

- CLAUDE.md's standing rule: **development/local always uses the Neon
  `DATABASE_URL` already configured in `apps/api/.env` — never point
  local dev at the production database.** This file doesn't restate that
  rule, it reinforces it: treat it as load-bearing, not a suggestion.
- Before running any migration that will touch a real (dev or prod)
  database, confirm which instance `DATABASE_URL` actually resolves to —
  don't assume from the variable name alone. This repo's production
  `.env` has at times pointed at a Neon instance shared with development,
  which is exactly the kind of thing that looks fine until a migration
  runs somewhere unintended. When in doubt, do a read-only check
  (`SELECT current_database()`, check row counts/timestamps against what
  you expect) before writing.
- If you ever discover migration history that doesn't match the live
  database state (a stuck `_prisma_migrations` record, a table that
  exists without a corresponding migration file), do not run `prisma
  migrate reset` to "fix" it — that drops all data. Repair the history
  with `prisma migrate resolve --applied` after confirming the live
  schema is actually correct, the way this was done earlier in this
  repo's history for a drifted `Session`/`CompanyProject` migration state.

## Testing portal (testing.buyootna.cloud / .com)

`apps/web/testing` + `apps/api/src/features/testing-portal/`. It runs on the
production server against production data, behind its own password
(`TestingCredential` LOGIN, `testing:set-password`) and token secret
(`TESTING_JWT_SECRET`) — never the app's or the docs portal's.

Two capabilities exist **by the owner's explicit decision (2026-10-26)**,
after the risk was explained, and break the rules above on purpose:

1. **Every user's OTP is shown** (not only test accounts). Anyone with the
   portal password can sign in as any real user. Safeguards that must stay:
   codes are hidden until tapped and every reveal is written to
   `TestingAuditLog` (who, which recipient, when); codes live only in memory
   and are dropped when used or expired — never written to the database,
   logs or a cache (the PWA's service worker caches no API data). Phone
   OTPs go through Twilio Verify with a code the server makes (`customCode`,
   2026-10-29, at the owner's request so QA sees every code); Verify
   delivers it, the server checks it (in memory, like the feed) and reports
   it approved to Twilio, as Twilio requires for custom codes. This is for
   the QA phase: `TESTING_SHOW_SMS_CODES=false` in the server's
   `apps/api/.env` turns it off (Verify makes the code again, unseen). If the Twilio account has custom codes disabled,
   Verify makes the code and that one can't be shown.
   - **Own SMS** (2026-11-09, owner's request): with `TWILIO_SMS_FROM` set
     (a Messaging Service SID `MG…` or a registered sender), codes skip
     Verify: the server makes the code, sends it as a plain SMS through
     Twilio Messaging and checks it itself (in memory, like the custom-code
     path), so the portal shows every phone code with no Twilio permission.
     `TESTING_SHOW_SMS_CODES=false` still hides them from the portal.
   - **QA test numbers** (2026-11-09, owner's request):
     `TESTING_SMS_TEST_NUMBERS` (comma-separated E.164 prefixes, each at
     least the country code and 4 more digits, e.g. `+9655000`) sends no
     SMS to matching numbers; the code is only on the portal. Anyone with
     the portal password can verify such a number without the phone, so
     the variable must be removed (or `TESTING_SHOW_SMS_CODES=false`,
     which also turns it off) before launch.
2. **Wiping the production database** from the portal: typed confirmation
   («buyootna-production»), the separate DANGER password, a 10-second
   countdown, and a `pg_dump` to S3 first — no backup, no wipe. The backup
   must be private: the bucket policy makes every prefix public except the
   ones in its `NotResource` list (`chat/`, `stories/`, `backups/`,
   `exports/`), so the wipe checks the uploaded backup can't be read
   anonymously, and if it can, deletes it and stops. Admin export files
   (`exports/`, «ملفات التصدير») get the same check after each upload: a
   file anyone could read is deleted and the export fails. A wrong DANGER
   password is a 403 (5 per IP per 15 minutes) and is audited. Seeding only
   runs on a database with no users, and never creates the admin account.

Don't widen either (e.g. persist codes, skip the backup) without the owner.
If the portal password may have leaked, rotate it at once
(`docker compose run --rm api node dist/src/scripts/testing-set-password.js LOGIN`
signs everyone out) and review `TestingAuditLog`.
