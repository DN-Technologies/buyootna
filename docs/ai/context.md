# AI Context — Buyootna Monorepo

Always read this file first, on every task, before touching any code. Do
**not** read the other files under `docs/ai/` by default — only the ones
relevant to the task at hand, per the routing table below.

## What this is

Buyootna is a real-estate platform: a NestJS + Prisma/PostgreSQL API, an
Expo/React Native mobile app, and several Next.js web portals, in a single
PNPM workspace.

| Directory | Package Name | Description |
| :--- | :--- | :--- |
| `apps/api` | `api` | NestJS REST & WebSocket Backend API (Prisma + PostgreSQL) |
| `apps/mobile` | `buyootna` | React Native & Expo Router Mobile Application |
| `apps/web/landing` | `@buyootna/web-landing` | Next.js Marketing & Landing Page |
| `apps/web/companies` | `@buyootna/web-companies` | Next.js Corporate / Company Portal |
| `apps/web/offices` | `@buyootna/web-offices` | Next.js Real Estate Agency / Office Portal |
| `apps/web/management` | `@buyootna/web-management` | Next.js Property Management Portal |
| `apps/web/admin` | `@buyootna/web-admin` | Next.js System Administrator Dashboard |
| `apps/web/docs` | `@buyootna/web-docs` | Next.js QA docs portal (docs.buyootna.cloud): user stories, test tracking, role passwords |
| `apps/web/testing` | `@buyootna/web-testing` | Next.js testers' portal, mobile-first PWA (testing.buyootna.cloud): health, metrics, logs, builds, OTPs, test data tools |
| `packages/ui` | `@buyootna/ui` | Shared UI components package |

## Where to read next

Read extra docs only when relevant — don't load all of them for every task:

- **Architecture / modules / data flow / new dependencies** → [`architecture.md`](./architecture.md)
- **Behavior changes / validation / new tests** → [`testing-policy.md`](./testing-policy.md)
- **Auth / permissions / PII / admin / third-party integrations / DB access** → [`security-policy.md`](./security-policy.md)
- **Release / OTA / native build / version bump / production-impacting change** → [`release-policy.md`](./release-policy.md)
- **Environments (dev server, Beta app), feature flags, step-by-step release / hotfix / rollback** → [`docs/architecture/environments.md`](../architecture/environments.md), [`docs/architecture/feature-flags.md`](../architecture/feature-flags.md), [`docs/releases/`](../releases/)
- **Code review tasks** → [`code-review.md`](./code-review.md)
- **Unclear domain terms** → [`glossary.md`](./glossary.md)

## Rules that apply to every task, regardless of category

1. **Jest v29 everywhere.** Both `apps/api` and `apps/mobile` must stay on
   `jest@^29.7.0` / `@types/jest@^29.5.14` — `ts-jest` v29 and `jest-expo`
   require it. Do not upgrade Jest to v30.
2. **One lockfile.** Never let a `pnpm-lock.yaml` exist inside a
   sub-package (e.g. `apps/api/pnpm-lock.yaml`). Only the root lockfile is
   real. The root `.npmrc` sets `node-linker=hoisted` so React Native /
   Expo native modules resolve from a flat `node_modules/` (no
   `node_modules/.pnpm/...` paths baked into CocoaPods). If the linker
   ever changes, re-run `pod install` in `apps/mobile/ios` or the iOS
   build fails with missing-file errors pointing into the old layout.
3. **Branching: every change goes through `dev`.** `main` is production,
   `dev` is the integration branch.
   - Every change branches off `dev` and returns through a PR into `dev`.
   - `main` takes only a release PR from `dev`, or an urgent production fix
     from a `hotfix/*` branch cut from `main`, which is then merged back
     into `dev` the same day (a PR from `main` into `dev`).
   - Nothing is pushed straight to either branch, and neither branch is
     ever deleted. The pre-push hook blocks direct pushes from this machine.
     **GitHub does not enforce any of this today**: the organisation is on
     GitHub Free with a private repo, which has no branch protection or
     rulesets, so `main` and `dev` can be pushed to, force-pushed or deleted
     by anyone with write access (`dev` was deleted by mistake on
     2026-12-05 and restored). A PR into `main` from any other branch fails
     the "Release Source" check (`.github/workflows/branch-rules.yml`), but
     the check isn't required, so it only warns.
   - No review approval is required (the code owner can't approve their own
     PRs); the gate is CI plus the release PR itself. How a release ships
     (CD, OTA) is in `release-policy.md`.
4. **Verify empirically, not just by typechecking.** A passing `tsc
   --noEmit` or a green test suite is necessary but not sufficient for
   anything integration-shaped (API contracts, OTA publishes, DB
   migrations). Prefer curl-testing a running server, inspecting an actual
   built artifact, etc. over trusting static checks alone. If you genuinely
   can't verify something live in your environment, say so plainly instead
   of claiming it works.
5. **Docs follow the code.** Any change to user-visible behaviour, an API
   contract (route, request/response shape, error message, permission), or
   a release/version must update the matching QA story in
   `apps/web/docs/src/data/` in the same PR: add or edit its acceptance
   criteria and test scenarios in both English and Arabic, and set its
   `updatedIn` to the branch/PR. A new feature gets a new story; a story
   that no longer applies is removed, not left stale. Pure refactors with no
   behaviour change are exempt, and the PR says so. Run
   `pnpm --filter @buyootna/web-docs check` before handing work back.
6. **Direction and text (mobile).** The layout follows the app's language
   (`apps/mobile/src/shared/utils/rtl.ts`): right-to-left in Arabic, the
   default, and left-to-right in English. In Arabic, on `<Text>` React Native
   swaps left and right, on iOS and Android alike: `textAlign: 'right'` /
   `text-right` puts text on the **left** edge, and `'left'` / `text-left`
   on the **right** (start) edge. Text inputs (`TextInput`,
   `BottomSheetTextInput`…) are **not** swapped: `text-right` is right
   there. Write `text-left` / `textAlign: 'left'` on text for
   "start from the beginning of the line": the right in Arabic, the left in
   English. Anything else that depends on the direction comes from
   `src/shared/utils/rtlText.ts`, never a fixed value: `TEXT_DIR` (the app's
   own text), `CONTENT_TEXT` (typed by people or sent by the server),
   `INPUT_DIR` / `INPUT_ALIGN` / `INPUT_ALIGN_CLASS` (inputs),
   `BACK_CHEVRON` / `FORWARD_CHEVRON` / `BACK_ARROW` (Feather icons),
   `MIRROR_IN_RTL` / `MIRROR_IN_LTR` (drawn icons, which React Native never
   flips) and `LAYOUT_DIR` for a choice in code. Prices, phone numbers,
   emails and code boxes stay `'ltr'` in both languages.
   `pnpm --filter buyootna lint:rtl` (also in CI) fails on
   a `right` alignment outside an input and on a fixed
   `writingDirection: 'rtl'` (reels is exempt from the second until it takes
   these styles); when one is truly meant, keep it with
   `// eslint-disable-next-line no-restricted-syntax -- rtl-ok: <why>`.
   Verified on the iOS simulator and in React Native's Android
   `TextLayoutManager` / `ReactTextInputManager` (owner QA, Dec 2026).
   New text goes through `t('feature.group.name')` from `@/shared/i18n`, a
   named English key with its Arabic in `src/shared/i18n/ar/<feature>.json`
   and its English in `en/<feature>.json`; `pnpm --filter buyootna
   lint:i18n` (also in CI) checks both. See "Languages" in
   `architecture.md`.

7. **Production only on an explicit instruction.** Production is real
   users and real money; nothing reaches it as a side effect of other work.
   Each of these needs the owner to ask for it **in so many words, for this
   change, in the current conversation**:
   - merging anything into `main` (release PRs and `hotfix/*` PRs);
   - running CD (`cd.yml`) or anything else on the production server;
   - publishing an OTA on the `production` channel;
   - a production native build or a store submission (`eas build` /
     `eas submit --profile production`);
   - changing production data, settings, secrets, DNS, storage or payment
     configuration (including the testing portal's wipe or seed there).

   General approvals don't stretch to production: "go ahead", "merge",
   "continue" or "do the next step" cover work in `dev`, the dev server and
   the Beta app, and stop at the release PR. An approval covers the change
   it was given for, not later ones. When in doubt, ask, naming exactly
   what would reach production. A new feature goes to production either
   approved, or merged behind a feature flag that is OFF there
   (`docs/architecture/feature-flags.md`). The release steps are in
   `docs/releases/release-workflow.md` and `hotfix-workflow.md`.

## If a task conflicts with a documented rule

If what's being asked would change something documented as a rule or
contract in one of the linked files above (an architectural pattern, a
security boundary, a release-safety check, a testing convention) — stop,
explain the conflict and its consequences to the user, and get explicit
approval before proceeding. Don't silently work around an established
contract.
