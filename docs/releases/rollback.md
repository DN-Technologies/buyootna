# Rollback: undoing a bad release

What can be undone right away, what can't, and how. First decide whether to **roll back** (the old version was fine) or **fix forward** (a small hotfix is quicker and safer, especially when a migration ran).

| What | Undo? | How fast |
|---|---|---|
| Production API / web (CD) | Yes: redeploy the previous commit | ~10 min (it rebuilds on the server) |
| Dev API / web | Automatic on a failed health check; or by hand | ~1 min |
| OTA update (app JS) | Yes: republish the previous update group | Minutes; phones pick it up on their next launch |
| Native app build | **No**: users keep what they installed | Ship a fixed build or an OTA |
| Database migration | **No** automatic down-migrations | Fix forward; restoring a backup is the last resort |
| Feature behind a flag | Yes: switch it OFF in admin («مفاتيح الميزات») | ≤15 s (API), ≤5 min (app) |

Before anything else, a flag can turn off a broken feature that's behind one, with no deploy.

## Production API and web sites

Production builds on its server from `main` (`cd.yml`). Rolling back means making `main` the good code again and running CD:

```sh
git fetch org
git checkout -b hotfix/revert-<what> org/main
git revert -m 1 <merge commit of the bad release PR>     # or the bad commit
git push -u org hotfix/revert-<what>
gh pr create -R DN-Technologies/buyootna --base main --title "hotfix: revert <what>"
# merge, then run CD with confirm_sha = the new main commit; then sync main → dev (hotfix-workflow.md step 4)
```

A revert keeps the history and goes through the same guarded CD. **Don't** `git reset` `main` or change the server's checkout by hand.

**If the bad release ran a migration,** reverting the code doesn't undo the schema. The old code must still work with the new schema; additive migrations guarantee that. If it doesn't, fix forward instead.

Once production pulls prebuilt images (plan phase 7.3), a rollback will just redeploy the previous image tag, in about a minute.

## Development server

`deploy-dev.yml` rolls back to the previous images by itself when the new commit doesn't report healthy. By hand, on the server:

```sh
cd /opt/buyootna
export TAG=$(cat .deployed.previous) && docker compose up -d && echo "TAG=$TAG" > .env
curl -s https://api.dev.buyootna.com/health
```

## OTA updates (the app's JavaScript)

```sh
eas update:list --branch production                     # find the last good update group
eas update:republish --group <good-group-id> --channel production
```

Use `--channel beta` / `--branch beta` for Buyootna Beta. Phones get the republished update on their next launch with a connection. More options are in `docs/OTA_RELEASE_WORKFLOW.md` §10.

## Native builds

A store build can't be recalled. Either:
- fix it by OTA, if the problem is in JavaScript; or
- ship a patch build (for example 1.7.1) through the stores.

Keep store rollouts phased (Play's staged rollout, App Store's phased release) for risky builds, so a bad one can be halted.

## Database

Migrations only go forward. In order of preference:
1. **Fix forward:** a new migration that repairs the schema or data.
2. **Point repair:** a targeted script with its own approval.
3. **Restore a backup** (last resort: everything written after the backup is lost).
   - **Production:** CD's pre-migration dump and the daily backups in `./backups/postgres` on the server (off-site copies: plan phase 7.2).
   - **Dev:** `/opt/buyootna/backups/postgres`.
   - Restore into a **new** database first, check it, then switch over.

Production restores are done only with explicit approval. They never run automatically.
