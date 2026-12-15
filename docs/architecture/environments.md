# Environments: Development and Production

Buyootna runs in two fully separate environments. This page is the map: what each one is, what's separate, and which settings differ. The release steps that move code between them are in `docs/ai/release-policy.md`.

> Status (2026-12-03): Phase 1 (code groundwork) is in. The dev server, dev buckets and Beta app are set up in later phases. Until then, everything below marked *(planned)* doesn't exist yet.

## The two environments

| | Development | Production |
|---|---|---|
| Purpose | Test merged work before release; QA; Beta app | Real users |
| Code | `dev` branch, deployed automatically *(planned)* | `main`, deployed by hand (`cd.yml`) |
| Server | Its own Hostinger VPS *(planned)* | The current VPS (shared with dar-alnokhba) |
| Domains | `*.dev.buyootna.com` *(planned)* | `*.buyootna.cloud` and `*.buyootna.com` (moving to .com gradually) |
| Database | Its own Postgres, seed and demo data only | The server's Postgres |
| Mobile app | «Buyootna Beta» (`com.buyootna.app.beta`, `com.constyoussef.buyootna.login.beta`), channel `beta` | «Buyootna» (`com.buyootna.app`, `com.constyoussef.buyootna.login`), channel `production` |

**Never shared:** databases, database credentials, JWT and portal secrets, S3 buckets and their keys, Tap keys, Twilio/Resend keys, `.env` files, servers.
**Shared on purpose:** the code, the API Docker image, the AWS account (separate buckets and IAM users), the EAS project (separate apps and channels), the Sentry projects (split by environment), the Google Cloud project and Apple team (separate OAuth clients and bundle IDs).

## Kinds of configuration

| Kind | Where | Examples | Changing it |
|---|---|---|---|
| Server env (runtime) | `apps/api/.env` on each server, never committed | `APP_ENV`, `DATABASE_URL`, `MESSAGING_ALLOWLIST`, `SENTRY_DSN` | Edit on the server, restart the container |
| Web build-time | `--build-arg NEXT_PUBLIC_API_URL` on the web Dockerfiles | dev images get `https://api.dev.buyootna.com`; production passes nothing | A new image |
| App build-time | `eas.json` build profile `env` (and `APP_VARIANT`) | `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_APP_ENV`, bundle IDs | A new native build; JS-only values also by OTA via `release-ota.js` |
| Feature flags | The `FeatureFlag` table, toggled in each environment's admin («مفاتيح الميزات»); see [`feature-flags.md`](feature-flags.md) | Unreleased features, testers only, gradual rollout, kill switch | Admin panel, no deploy |
| Secrets | Server `.env`, GitHub Environment secrets, EAS secrets | Keys, tokens, passwords | Never in git, logs or docs |

## API settings that differ by environment (names only)

| Variable | Development | Production |
|---|---|---|
| `APP_ENV` | `development` | unset (or `production`) |
| `NODE_ENV` | `production` (same image; keeps security defaults) | `production` |
| `MESSAGING_ALLOWLIST` | testers' phones (E.164) and emails, comma-separated | unset (ignored in production) |
| `TESTING_SMS_TEST_NUMBERS` | QA prefixes | as today |
| `DATABASE_URL`, `DIRECT_URL` | dev Postgres | production Postgres |
| `AWS_*`, `CLOUDFRONT_*`, `STORIES_S3_*` | `buyootna-dev-*` buckets, dev-only IAM user | production buckets |
| `TAP_SECRET_KEY` | Tap **test** key | Tap live key |
| `TWILIO_*` | Twilio subaccount | main account |
| `RESEND_API_KEY` | its own key | production key |
| `JWT_SECRET`, `DOCS_JWT_SECRET`, `TESTING_JWT_SECRET` | new values | production values |
| `APPLE_CLIENT_ID`, `GOOGLE_CLIENT_ID` | include the Beta app's IDs | production IDs |
| `PUBLIC_SITE_URL`, `FRONTEND_URL`, `BACKEND_URL` | `*.dev.buyootna.com` | production domains |
| `SENTRY_DSN` | set; events tagged `development` | set; events tagged `production` |

### What `APP_ENV=development` changes in the API

- **Messaging allowlist:** SMS (codes and plain texts) and emails go out only to `MESSAGING_ALLOWLIST`. Any other phone is handled like a QA test number (no SMS; the code appears on the testing portal's الرموز). Any other email is only logged. Code: `apps/api/src/core/environment/app-env.ts`, used by `core/twilio/twilio.service.ts` and `core/mail/mail.service.ts`.
- **Labels:** `/health` and Sentry report `development`.

Nothing else: the same security defaults as production apply (`NODE_ENV=production`).

## Health check

`GET /health` (public, no-store) answers `{ status, environment, commit, database }`, with 503 when the database is unreachable. Deploys check that `commit` is the SHA just deployed; uptime monitors watch it. The detailed check (S3, email, SMS, migrations, web apps) stays behind the testing portal's sign-in (`/testing-portal/health`).

## Mobile app variants

`apps/mobile/app.config.ts` builds Buyootna by default, and «Buyootna Beta» with `APP_VARIANT=beta` (eas.json profiles `beta` and `beta-apk`):

| | Buyootna | Buyootna Beta |
|---|---|---|
| iOS bundle ID | `com.buyootna.app` | `com.buyootna.app.beta` |
| Android package | `com.constyoussef.buyootna.login` | `com.constyoussef.buyootna.login.beta` |
| Scheme | `buyootnamobile` | `buyootnabeta` |
| Link domain | `buyootna.cloud`, and `buyootna.com` from the build after 1.8.0 | `dev.buyootna.com` |
| API | `https://api.buyootna.cloud` | `https://api.dev.buyootna.com` |
| EAS Update channel | `production` (from `main` only) | `beta` (from `dev` only) |
| Sentry environment | `production` | `beta` |
| Icon / look | the logo | the logo over an orange **BETA** band (`scripts/gen-beta-icons.js`), and an orange line plus a «BETA» tag on every screen (`BetaBadge`) |

A test (`apps/mobile/__tests__/appConfig.spec.ts`) pins production's resolved config in a snapshot, so a change meant for Beta can't alter the real app unnoticed. `release-ota.js` refuses to publish `production` unless HEAD is `main`'s tip, and `beta` unless HEAD is `dev`'s tip.

**Still to do for Beta:** the iOS Google OAuth client ID in the `beta` profile (Google sign-in on iOS Beta), and the Beta `.well-known` files on the dev landing site (reel links opening Buyootna Beta).
