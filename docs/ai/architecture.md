# Architecture

Read this when a task touches module structure, data flow, the Prisma
schema, navigation structure, state management, or adds a new dependency.

## Backend (`apps/api`)

- **Framework**: NestJS (v11), TypeScript strict mode.
- **Module layout**: every feature under `src/features/<name>/` follows
  `module.ts` / `controller.ts` / `service.ts` / `dto/`. Mirror this for
  new features rather than inventing a new layout.
- **ORM**: Prisma (v7) via `@prisma/adapter-pg` over `pg.Pool`, PostgreSQL
  — in production, the server's `postgres` container (docker-compose.yaml,
  Postgres 17, backed up daily into `backups/postgres`), moved from Neon
  with `scripts/migrate-from-neon.sh`; Neon stays for development. The schema is split across multiple `.prisma`
  files by feature (e.g. `identity.prisma`, `properties.prisma`,
  `alerts.prisma`) and loaded together via `--schema=prisma` (the whole
  `prisma/` directory, not a single file) — every Prisma CLI command in
  this repo passes that flag. `schema.prisma` holds only the generator and
  datasource; add a model to the file for its area (or a new one), not there.
- **Testing**: Jest v29 + `ts-jest`. Every constructor-injected dependency
  in a `.spec.ts` needs a matching mock provider — see
  [`testing-policy.md`](./testing-policy.md).

### The Identity model

`Identity` (+ one of `IndividualIdentityData` / `CompanyIdentityData` /
`OfficeIdentityData`) is the current source of truth for login and
ownership — not the legacy `User`/profile models, which are being phased
out. When adding a new model that belongs to an account:

- Give it a single required `identityId` FK. Do **not** add a parallel
  `userId` field "for compatibility" — that dual-field pattern only exists
  on models that predate the Identity migration (`Favorite`, `Property`)
  and is not something to replicate going forward.
- Opaque location/category picker values (e.g. `governorateId`, `areaId`
  on `Property`/`Alert`) are plain strings matching a local, hardcoded
  list on the mobile side — not real foreign keys. This is deliberate,
  existing precedent; don't "fix" it into a real relation without checking
  with the user first, since it'd require reworking the mobile pickers too.

## Mobile (`apps/mobile`)

- **Framework**: Expo (v54) + Expo Router (v6) + React Native (v0.81),
  New Architecture enabled.
- **Routing**: file-based via Expo Router, with route groups per account
  type — `(individual)/`, `(company)/`, `(office)/`, plus `(auth)/` for
  the signup/login flows and top-level routes (`chat/`, `property/`, etc.)
  shared across account types.
- **State**: Zustand stores under `src/shared/store/`. Form validation via
  Zod schemas.
- **Data fetching**: `@tanstack/react-query`, configured in
  `src/shared/api/queryClient.ts` with a global `staleTime: 30_000`.
  **The established pattern in this codebase is explicit `refetch()`
  inside `useFocusEffect` when a screen needs fresh data on return — not
  `queryClient.invalidateQueries`, which has zero uses anywhere in this
  repo.** Follow the existing pattern (see `activity.tsx`, `chat/index.tsx`
  for examples) rather than introducing the alternative.
- **Feature flags**: `EXPO_PUBLIC_ENABLE_COMPANY_ACCOUNTS` gates the whole
  `(company)` tab group and company signup behind `ComingSoonGate` —
  see [`glossary.md`](./glossary.md). It's `=true` only in local `.env`
  for day-to-day company-feature dev work, and must stay unset in every
  build profile that ships to real users. See
  [`release-policy.md`](./release-policy.md) for why this specific flag
  has already caused a production incident when a publish tool didn't
  account for it.
- **Server switches**: reels are hidden by `REELS_ENABLED` and
  `REELS_TESTER_USER_IDS` in the server's `apps/api/.env`, not by an
  `EXPO_PUBLIC_*` flag, so they turn on or off with an API restart and no OTA.
  The app asks `GET /reels/availability` and treats an error as off; every
  other `/reels` route answers 404 to anyone the switch is off for.
  `REELS_RANKED_FEED=true` sorts the feed by `Reel.rankScore` instead of
  newest first; scores refresh hourly either way, so it can be turned on once
  there is real watch data.

## Languages (mobile)

Arabic (the default) and English. The plan ships in phases; until the last,
most screens are still Arabic only and the choice is behind the
`english-language` flag.

- **`t()`** (`src/shared/i18n/`, i18next) takes a named English key by
  feature, `t('settings.language.title')` (owner, 2026-12-20). The first
  part is the file: the Arabic is in `ar/settings.json`, the English in
  `en/settings.json`, both listed in `resources.ts`. Arabic is the default
  and the fallback: a key without English shows its Arabic, never the key.
  Values: `{{name}}`; counts: `count`, with `_one` / `_other` in both files
  (Arabic may add `_zero`, `_two`, `_few`, `_many`; a missing form reads
  `_other`); two meanings: two keys, or a `context` (`key_room`).
- **`pnpm --filter buyootna lint:i18n`** (also in CI): no Arabic outside
  `ar/*.json` in finished folders (`FINISHED` in `scripts/lint-i18n.js`;
  a stored or sent value is kept with `// i18n-ok: <why>`), every key with
  its Arabic and its English, every Arabic entry used, the same `{{values}}`
  in both. `--missing` lists the keys still without English.
- **A change restarts the app** (the layout direction needs it), so `t()` is
  a plain function, fine in module-level constants and Zod schemas.
- **Direction-dependent styles** are constants in
  `src/shared/utils/rtlText.ts` (`context.md` rule 6).
- **The choice** is a file read synchronously at start (`language.ts`). The
  phone's language is not followed.
- **English needs a 1.9+ binary** (`ENGLISH_MIN_RUNTIME`): older iOS builds
  force RTL on every cold launch.
- **The API** is told by `X-App-Language`, never by `Accept-Language`, which
  phones fill in themselves; without it (older apps, admin) it answers in
  Arabic (`core/i18n/app-language.ts`).
- **API messages stay Arabic in the code.** Each has a named key in
  `apps/api/src/i18n/ar/<feature>.json`, byte for byte, with its English
  under the same key in `en/`. For an English request the exception filter
  (errors and validation) and `MessageLanguageInterceptor` (a success
  answer's top-level `message`) look the key up from the Arabic
  (`core/i18n/api-text.ts`). A message with values is written once with
  `{{names}}`; the values are read back out of the Arabic, and a value that
  is itself a known text («3 أيام», «شركة») is translated too. `{{n}}`,
  `{{count}}`, `{{max}}` and the like only match digits. Only `message` is
  translated, never data. In a folder listed in
  `api-text.coverage.spec.ts`, a new Arabic message without its entry fails
  the API tests.
- **Pushes and the notifications list** follow each device: the app's
  `PATCH /devices/current/push-token` (on every start, so after a language
  switch too) saves `Session.language`, and `PushService` sends an English
  device the push's title and body through the same lookup. Stored
  notifications stay Arabic; `GET /notifications` answers an English app in
  English. Push texts live in `src/i18n/*/push.json`. Chat pushes (a name and
  what was typed) are not translated.
- **Emails and the code SMS**: the request's language is also in the
  request context (`currentRequestLanguage()`, core/observability), so an
  OTP subject, the code SMS (`smsCodeBody`, and Twilio Verify's `locale`) and
  the new-device email follow the app that asked. What an admin's action
  sends (the verification emails) uses the recipient's language instead:
  `userLanguage()` (core/i18n), from their last-used device. Templates keep
  their Arabic and wrap it in `textIn(lng)`; `emailLayout()` turns them left
  to right. Texts: `src/i18n/*/email.json`, `sms.json`.
- **Plans** (`GET /plans`, `/company-plans`, `/company-subscriptions/me`
  and history) go through `planInLanguage()` (core/i18n): an admin's
  `Plan.nameEn` when set, else the lookup (`plans.json`) for names, feature
  lines and badges. Feature lines come from the admin editor's fixed
  patterns, so a new pattern needs its English in `plans.json`.
- **Never translate what is stored or sent**: service specialties and request
  types are saved as Arabic strings. Translate on display only.
- **Display names for data**: `serviceName()` (`shared/data/serviceCatalog.ts`),
  `placeName()` (`utils/data/locations.ts`) and `categoryName()` /
  `rentalStatusName()` (`utils/data/propertyCategories.ts`) show a stored
  Arabic value in the language. Each value has an English key in
  `ar/serviceCatalog.json`, `ar/locations.json` and
  `ar/propertyCategories.json` («finishing»: «التشطيب»), with its English
  under the same key in `en/`; the helper finds the key from the stored
  value, and a value not in the list shows as it is. Picker options keep the
  Arabic as `id` and send the `id`, never the `label`.
- **Logic never reads the words shown**: decide by a type, an id or the API's
  enum (a notification's `type`, the map tab's `MapPinType`, a card's
  `category`), not by Arabic text that will be English in English.

## Languages (landing)

`apps/web/landing` has its own small i18n (no package): `src/i18n/`.

- **URLs**: pages live under `app/[locale]/`. `src/proxy.ts` serves the
  Arabic URLs as they always were (`/properties` → `/ar/properties`
  internally), sends a typed `/ar/...` back to the plain URL, and serves
  `/en/...` only when the server has `LANDING_ENGLISH=on` (set in
  `deploy/dev/docker-compose.yml` only; production stays Arabic-only and
  `/en` is a 404). `/.well-known/*` stays outside `[locale]`, and
  next.config's `/property/:id` redirect runs before the proxy.
- **Text**: named English keys, `t('home.hero.title')`; the first part is
  the file in `src/i18n/messages/{ar,en}/`, listed in `messages/index.ts`.
  Server components: `getT()` / `getI18n()` (`i18n/server.ts`, from
  `next/root-params`); client components: `useT()`, `useLocale()`
  (`i18n/client.tsx`). `{{name}}` values; a missing English falls back to
  the Arabic.
- **Data labels** (areas, categories, specialties, listing types) go
  through `term()` / `useTerm()`: `src/i18n/terms/en.json`, built by
  `scripts/sync-terms.mjs` from the mobile app's lists plus
  `terms/extra.en.json`. What is sent to the API stays Arabic.
- **Links**: `Link`, `useRouter`, `usePathname` from `@/i18n/navigation`
  keep the visitor in their language; never `next/link` directly.
- **Direction**: logical classes (`start-0`, `ps-4`, `text-start`,
  `border-s`); icons that point "back" or "forward" flip with
  `ltr:-scale-x-100`.
- **The switch** (`LanguageSwitch`) shows only while English is on: the
  proxy sets the `landing_en` cookie, so static pages need no per-request
  render. The proxy also adds hreflang `Link` headers.
- **API**: `lib/api.ts` (browser) and `lib/data.ts` (server) send
  `X-App-Language`.
- **`scripts/check-i18n.mjs`** runs before `next build`: same keys and
  `{{params}}` in ar and en, none empty, every key the code names exists,
  and no Arabic left in the files listed in `FINISHED`. A line that must
  keep Arabic (a value saved as the app writes it, a data label shown
  through `term()`) carries an `i18n-ok:` comment saying why.
- **Form choices**: `SelectField`, `RadioRow` and `MultiSelectField`
  (`components/forms/controls.tsx`) show each option through `term()`,
  so their `label`s stay Arabic data and the saved value is unchanged.
- **Legal pages** (`/terms`, `/privacy`, `/refund-policy`): there is no
  English text until a legal review. `LegalDocument` keeps the Arabic
  text (`lang="ar" dir="rtl"`) and, under `/en`, puts an English note
  above it.

## Deeper reference

- `docs/plans/` — historical feature-design docs (already implemented;
  useful for "why does X work this way" archaeology, not a place to add
  new plans).
- `docs/flows/` — guest-mode UX flow documentation with screenshots.

Don't duplicate either of those into this file — link to them instead if a
task needs that level of detail.
