# Feature flags

Switch a feature on or off **per environment**, with no deploy and no app release. The plan's phase 6 is described in `docs/architecture/environments.md`.

## When to use one

- **Code merged into `dev` that isn't approved for release yet.** Ship it behind a flag that's OFF in production. The release can then go out with the code inside it, switched off.
- **Testers only:** turn on the TESTERS state.
- **Gradual rollout:** use PERCENT.
- **Kill switch:** turn a broken feature off without an app release.

Not for secrets or per-server settings (those are env vars, see `environments.md`), and not for anything the server must enforce for security; a flag is about visibility.

## States

| State | Who gets it |
|---|---|
| `OFF` | Nobody. New flags start here, and an **unknown flag is always off**. |
| `TESTERS` | Only the accounts in `testerUserIds`. These are user IDs, not personas, so a tester sees the feature on every persona. |
| `PERCENT` | The testers, plus a stable `percent`% of signed-in accounts. The same account always lands in the same 0–99 bucket for a flag (sha256 of `key:userId`), so raising the percentage only adds people. Signed-out visitors don't get it. |
| `ON` | Everyone, signed in or not. |

Each environment has its own database, so the dev server's flags and production's are separate. Create the flag in both admin panels: admin.dev for dev, admin for production.

## Where

| Layer | Code |
|---|---|
| Table | `FeatureFlag` (`apps/api/prisma/feature-flags.prisma`), migration `20261203120000_feature_flags` |
| API (app) | `GET /config/flags` → `{ [key]: boolean }` for the caller (sign-in optional) |
| API (admin) | `GET/POST /admin/feature-flags`, `PATCH /admin/feature-flags/:key`, each change audit-logged (`FEATURE_FLAG_UPDATED`) |
| API (server-side checks) | `FeatureFlagsService.isEnabled(key, userId)`: import `FeatureFlagsModule` |
| Admin | «مفاتيح الميزات» (`/feature-flags`) |
| App | `useFeatureFlag('key')` (`apps/mobile/src/shared/hooks/config/useFeatureFlag.ts`) |

The API caches flags for 15 seconds, so a change takes effect within that time. The app refreshes its flags every 5 minutes. While loading, offline or after an error, **every flag reads OFF**.

## Using one

```ts
// App
const showNewInvoices = useFeatureFlag('company-invoices-v2');
if (!showNewInvoices) return <OldInvoices />;

// API
if (!(await this.flags.isEnabled('company-invoices-v2', user.userId))) {
  throw new NotFoundException();
}
```

**Naming:** lowercase letters, digits and dashes, starting with a letter, 2–50 characters (`reels`, `company-invoices-v2`).

**Retire a flag** once the feature is ON for everyone in production and stable. Remove the checks from the code, then leave the row in place (it does nothing) or switch it OFF.

## Reels: moving from env switches to the `reels` flag

Reels is open to a caller when **the `reels` flag OR the old env switch** (`REELS_ENABLED`, `REELS_TESTER_USER_IDS` in the server's `apps/api/.env`) says so. Code: `apps/api/src/features/reels/reels.switch.ts`. Moving to the flag never closes reels for anyone. Migration `20261204100000_reels_flag` adds the flag, OFF.

To finish the move on a server:
1. In that server's admin («مفاتيح الميزات» → `reels`), set the flag to match the env:
   - `REELS_ENABLED=true` → **ON**;
   - only testers → **TESTERS** with the same user IDs.
2. Remove `REELS_ENABLED` / `REELS_TESTER_USER_IDS` from that server's `.env` and restart the API (`docker compose up -d api`).
3. From then on, reels is switched only in admin. Once every server is done, a later PR drops the env path.
