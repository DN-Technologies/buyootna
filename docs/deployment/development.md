# Development server

The development environment: where `dev` runs before anything reaches production. Overview and the settings that differ: [`docs/architecture/environments.md`](../architecture/environments.md).

## The machine

- Hostinger VPS `187.124.115.164`: 1 vCPU, 3.8 GB RAM, 2 GB swap, Ubuntu 26.04.
- **Shared** with another project (hawaleak: its own Docker stack in `/opt/hawaleak` and the host's nginx for hawaleak.com). Never touch its containers, volumes or nginx files.
- Buyootna dev lives in `/opt/buyootna` as its own compose project, `buyootna-dev`, with its own network and volumes. Ports are published on `127.0.0.1` only, and the host nginx fronts them.

| Service | Local port | Public name |
|---|---|---|
| api | 127.0.0.1:8100 | `api.dev.buyootna.com` |
| web-landing | 127.0.0.1:8101 | `dev.buyootna.com` (needs its DNS A record) |
| web-companies | 127.0.0.1:8102 | `companies.dev.buyootna.com` |
| web-offices | 127.0.0.1:8103 | `offices.dev.buyootna.com` |
| web-admin | 127.0.0.1:8105 | `admin.dev.buyootna.com` |
| web-testing | 127.0.0.1:8106 | `testing.dev.buyootna.com` (the testers' portal, for Buyootna Beta) |
| postgres, postgres-backup | not published | |

Not on dev for now (the server is small): web-management, web-docs. `management.dev` and `docs.dev` have DNS records but no site yet.

## Files

| In the repo | On the server |
|---|---|
| `deploy/dev/docker-compose.yml` | `/opt/buyootna/docker-compose.yml` |
| `deploy/dev/nginx/buyootna-dev.conf` | `/etc/nginx/sites-available/buyootna-dev.conf` (linked in `sites-enabled`) |
| (never committed) | `/opt/buyootna/.env.api`, `/opt/buyootna/.env.postgres`, `/opt/buyootna/.env.testing` (mode 600) |
| | `/opt/buyootna/.deployed`: the SHA running now; `.deployed.previous`; `.env` (`TAG=<sha>`, so plain `docker compose …` uses the running images) |

`.env.api` holds the dev values from the table in `environments.md`: `APP_ENV=development`, `MESSAGING_ALLOWLIST`, the dev database URL (`postgres:5432`), the dev buckets, the Tap test key, and so on. Names only here; the values live on the server.

## Images

Nothing is built on this server. `.github/workflows/images.yml` (called by the dev deploy on every push to `dev`) builds and pushes these images to GHCR (private):

- `ghcr.io/dn-technologies/buyootna-api:<sha12>`, the same image production will use;
- `ghcr.io/dn-technologies/buyootna-web-<app>:dev-<sha12>`, built with `NEXT_PUBLIC_API_URL=https://api.dev.buyootna.com`.

The server stores no registry login. Each deploy logs in with the workflow run's own token and logs out after pulling. For a manual pull, log in with your own token (`read:packages`), then `docker logout ghcr.io`.

## Automatic deploy

Every push to `dev` runs `.github/workflows/deploy-dev.yml`:
1. It builds the images (`images.yml`).
2. It joins Tailscale (`tag:ci`) and SSHes in as `deploy`. The key is the `development` environment's `DEV_SSH_KEY` secret and only works from Tailscale addresses.
3. It logs in to GHCR with the run's own short-lived token, pulls, and logs out.
4. It backs up, runs `prisma migrate deploy` and `up -d`.
5. It waits for `https://api.dev.buyootna.com/health` to report the new commit.

If that check fails, it brings back the previous images and fails the run. It also removes only Buyootna's old images, never anything global, because the server is shared. Re-run it by hand from Actions → Deploy Dev → Run workflow.

## Deploying by hand

```sh
cd /opt/buyootna
export TAG=<sha12>                      # from the images run
docker compose pull
docker compose up -d postgres
docker compose run --rm api npx prisma migrate deploy --schema=prisma
docker compose up -d
curl -s https://api.dev.buyootna.com/health   # commit must equal $TAG
echo "$TAG" > .deployed
```

**Rollback:** `export TAG=$(cat .deployed.previous)` and run `docker compose up -d`. Migrations only go forward. If one broke dev, fix it forward, or restore dev's database from `backups/postgres` (dev data is seed data).

## Data

Seed and demo data only. **Never** copy production data here. **Beta demo data** (5 companies, 5 offices, 20 ads; `company1..5@beta.buyootna.dev` and `office1..5@beta.buyootna.dev`, password `BetaDemo@2026`): Actions › Deploy Dev › Run workflow › `beta_demo: seed` (or `clear` to remove it). It's `apps/api/src/scripts/beta-demo.ts`, refuses unless `APP_ENV=development`, and a re-run replaces its own rows. Seed with `docker compose run --rm api npx ts-node prisma/seeds/seed.ts`, or from the testing portal (`testing.dev.buyootna.com` › الأدوات).

## Testing portal (testing.dev.buyootna.com)

The same portal as production (`apps/web/testing`), on dev's API and data. The deploy doesn't copy the compose or nginx files, so it was set up once by hand (2026-12-16), in this order:

1. **Secrets.** `/opt/buyootna/.env.testing`: `TESTING_JWT_SECRET=<new value, not production's>`. Put the same value in `.env.api`, plus `TESTING_HEALTH_WEB_URLS=landing=http://web-landing:3001,companies=http://web-companies:3002,offices=http://web-offices:3003,admin=http://web-admin:3005` so الحالة checks dev's sites. Give it `.env.api`'s owner and mode: `chown --reference=.env.api .env.testing && chmod --reference=.env.api .env.testing`. Deploys run as `deploy`: a root-owned file fails them with `open /opt/buyootna/.env.testing: permission denied`.
2. **Compose.** Add the `web-testing` service from `deploy/dev/docker-compose.yml` to `/opt/buyootna/docker-compose.yml`. Then re-run Actions → Deploy Dev, not `docker compose up -d`: the server keeps no registry login, so a pull by hand fails with `unauthorized`. The deploy pulls, starts the portal and restarts the API with the new values.
3. **nginx, before certbot.** Append the `testing.dev.buyootna.com` block from `deploy/dev/nginx/buyootna-dev.conf` to the server's copy. Don't copy the whole file over it: the server's copy has the `ssl` lines certbot added for the other dev sites, and the repo's doesn't. Then `sudo nginx -t && sudo systemctl reload nginx`, and only then `sudo certbot --nginx -d testing.dev.buyootna.com`. If no loaded block has that name, certbot writes it into `sites-available/default`, the host's catch-all shared with the other project; certbot's blocks there are appended after the original one, so remove them and run `certbot install --cert-name testing.dev.buyootna.com --nginx -d testing.dev.buyootna.com`.
4. **Passwords**, dev's own: `docker compose run --rm api node dist/src/scripts/testing-set-password.js LOGIN`, and again with `DANGER`.

The same order applies to any new dev site: its nginx block loaded first, then certbot.

## Logs

`docker compose logs -f api` (or any service). Errors also go to Sentry, environment `development`.
