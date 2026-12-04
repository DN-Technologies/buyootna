# Hotfix workflow: an urgent production fix while dev moves on

For a production problem that can't wait for the next release (login broken, payments failing, a crash). Everything else goes through `release-workflow.md`. `dev` may hold unreleased work; a hotfix must not carry it.

## 1. Branch from production

```sh
git fetch org
git checkout -b hotfix/<short-name> org/main      # main = what production runs
```

Make the smallest fix that solves it, with a test.

**Check it locally:**
- **API:** `pnpm --filter api test`.
- **App:** the mobile tests, `npx --prefix apps/mobile tsc --noEmit`, `pnpm --filter buyootna lint:rtl`.
- **Optional, on the dev server:** run **Deploy Dev** by hand on the hotfix branch. Dev then runs it until the next merge into dev redeploys.

## 2. PR into main

```sh
git push -u org hotfix/<short-name>
gh pr create -R DN-Technologies/buyootna --base main --title "hotfix(<area>): …"
```

The **Release Source** check allows `hotfix/*` into `main`. Merge once CI passes.

## 3. Ship it

As in `release-workflow.md` step 5:
- **CD** with `confirm_sha`, if the API, web sites or `docker-compose.yaml` changed.
- **OTA** from `main` (`--channel production`), if it's a JavaScript-only app fix.

A fix that needs a native change can't go by OTA. It needs a patch build (for example 1.7.1) through the stores.

## 4. Bring it back into dev the same day

```sh
gh pr create -R DN-Technologies/buyootna --base dev --head main \
  --title "Sync: <hotfix> (main → dev)"
```

**If it conflicts** (dev changed the same lines):
```sh
git checkout -b sync/main-into-dev org/dev
git merge org/main            # resolve: keep dev's work AND the fix
git push -u org sync/main-into-dev
gh pr create -R DN-Technologies/buyootna --base dev --title "Sync: <hotfix> (main → dev)"
```

**When resolving:**
- Never take "theirs" or "ours" wholesale. Never revert dev's unreleased work to make the merge easy.
- If the fix no longer applies on dev (the code moved), re-apply its intent there in the same PR and say so.

Without this step the next `dev → main` release would quietly undo the hotfix.

## Example

Hotfix #875 (2026-12-03): new stories went back to Stockholm while AWS's UAE region was down.
1. `hotfix/stories-back-to-stockholm` off `main`, PR into `main`, merged.
2. CD ran.
3. #877 synced it into `dev` the same day.
