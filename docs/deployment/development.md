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

Seed and demo data only. **Never** copy production data here. Seed with `docker compose run --rm api npx ts-node prisma/seeds/seed.ts`, or from the testing portal (`testing.dev.buyootna.com` › الأدوات).

## Testing portal (testing.dev.buyootna.com)

The same portal as production (`apps/web/testing`), on dev's API and data. The deploy doesn't copy the compose or nginx files, so it was set up once by hand:

1. `/opt/buyootna/.env.testing` (mode 600): `TESTING_JWT_SECRET=<new value, not production's>`. Put the same value in `.env.api`, plus `TESTING_HEALTH_WEB_URLS=landing=http://web-landing:3001,companies=http://web-companies:3002,offices=http://web-offices:3003,admin=http://web-admin:3005` so الحالة checks dev's sites.
2. Copy `deploy/dev/docker-compose.yml` to `/opt/buyootna/`, then `docker compose up -d` (the API restarts to read the new values).
3. Copy `deploy/dev/nginx/buyootna-dev.conf` to `/etc/nginx/sites-available/`, then `sudo certbot --nginx -d testing.dev.buyootna.com` and `sudo nginx -t && sudo systemctl reload nginx`.
4. The passwords, dev's own: `docker compose run --rm api node dist/src/scripts/testing-set-password.js LOGIN`, and again with `DANGER`.

## Logs

`docker compose logs -f api` (or any service). Errors also go to Sentry, environment `development`.
