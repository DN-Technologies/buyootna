# Release workflow: feature → dev → production

> **Rule (`docs/ai/context.md` rule 7):** nothing reaches production without the owner asking for it explicitly, for that change. That covers merging into `main`, CD, a `production` OTA, a production build or store submission, and production data. "Go ahead" covers `dev` and Beta only.

How a change reaches users. The branch rules are `docs/ai/context.md` rule 3; the protections that must not regress are in `docs/ai/release-policy.md`; the two environments are described in `docs/architecture/environments.md`.

```
feature/* ─PR─▶ dev ─(automatic)─▶ DEV server + Buyootna Beta     QA tests here
                 │
                 └─ release PR dev → main ─▶ CD (by hand) ─▶ PRODUCTION
                                          └▶ OTA (by hand) ─▶ Buyootna app
```

## 1. Build the change

```sh
git fetch org && git checkout -b feat/<name> org/dev     # or fix/<name>
# … code, tests, and the QA story in apps/web/docs/src/data/*.ts
node apps/web/docs/scripts/check-stories.mjs
git push -u org feat/<name>
gh pr create -R DN-Technologies/buyootna --base dev
```

**Not ready to show users yet?** Put its entry points behind a feature flag (`docs/architecture/feature-flags.md`) that is OFF in production. It can then be merged and released while switched off.

**Database changes are additive in the same release:**
- **Allowed:** new tables, and new nullable or defaulted columns.
- **Waits:** renames and drops wait until no live app version uses the old shape (see [Migrations](#migrations)).

## 2. Merge into dev: deploys to the development server

Merge once CI passes. `deploy-dev.yml` then runs automatically:
1. It builds the images and pushes them to GHCR.
2. On the dev server it backs up, runs `prisma migrate deploy`, and restarts.
3. It waits for `https://api.dev.buyootna.com/health` to report the new commit. If that fails, it rolls back to the previous images.

Check: Actions → **Deploy Dev** is green, and `curl -s https://api.dev.buyootna.com/health` shows the commit.

**App changes on Beta:**
```sh
git checkout dev && git pull org dev                    # HEAD must be dev's tip
pnpm --filter buyootna release:ota -- --channel beta --message "<what changed>"
```
This only reaches the **Buyootna Beta** app (channel `beta`). A native change (a new native module, permissions, app.config plugins) needs a new Beta build instead: `eas build --profile beta-apk --platform android` (iOS once Apple restores the account).

## 3. QA on dev

Test on the dev sites (`*.dev.buyootna.com`) and the Beta app against the QA stories. Dev has seed data only. Texts and emails go only to `MESSAGING_ALLOWLIST`; other login codes are in the dev API log or on the testing portal.

**Not approved?** Fix it with another PR into dev. If it blocks a release, turn its flag OFF, or revert its PR on dev; don't cherry-pick around it.

## 4. Release PR: dev → main

```sh
gh pr create -R DN-Technologies/buyootna --base main --head dev \
  --title "Release: <summary>" --body "<the PRs it carries; migrations and whether each is safe for app 1.7.0; whether an OTA is needed>"
```

CI and the **Release Source** check must pass. Merge it.

## 5. Ship production

**API, web sites or migrations changed: run CD.**
1. Actions → **CD Pipeline** → Run workflow → branch `main` → `confirm_sha` = the first 7+ characters of `main`'s latest commit (`git ls-remote org refs/heads/main`). Or:
   ```sh
   gh workflow run cd.yml -R DN-Technologies/buyootna --ref main -f confirm_sha=<sha>
   ```
2. CD refuses anything but `main` and that exact commit. It backs up, migrates, builds on the server and restarts.
3. It must see `https://api.buyootna.cloud/health` report the commit, otherwise it fails. Each deploy is recorded in `deploys.log` on the server and in the run summary.

**App changed: publish the OTA from main.**
```sh
git worktree add ../buyootna-ota org/main && cd ../buyootna-ota && pnpm install
pnpm --filter buyootna release:ota -- --channel production --message "<what changed>"
```
`release-ota.js` refuses unless HEAD is `main`'s tip, and asks you to type that commit's first 7 characters to confirm. It uses only `eas.json`'s production env, and it reaches only the binaries on the same runtime (app version 1.7.0 today). What can and can't go by OTA is covered in `docs/OTA_RELEASE_WORKFLOW.md`.

**Check:**
- `/health`;
- the sites (`buyootna.cloud`, `admin.`, `companies.`, `offices.`);
- the OTA on a phone (المزيد → about);
- Sentry, once it's on.

## Migrations

Every migration runs on dev first, automatically, before the release PR.

**Expand → migrate → contract:**
1. **Expand (release N):** add the new column or table and write to both shapes.
2. **Migrate:** backfill in a script or a migration.
3. **Switch:** read from the new shape.
4. **Contract (release N+1 or later):** drop the old shape once no live app version reads it.

A destructive migration (drop, rename, type change, NOT NULL on existing data) needs:
- its own approval;
- a fresh backup taken just before;
- a note in the release PR.

## Versions

- **App:** version rules are in `apps/mobile/VERSIONING.md`. `app.config.ts`'s `version` is the runtime: bumping it means a new native build, and OTAs reach only that version.
- **API and web:** releases are identified by commit SHA (`/health`, `deploys.log`). There are no separate version numbers.
