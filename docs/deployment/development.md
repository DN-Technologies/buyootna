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
| postgres, postgres-backup | not published | |

Not on dev for now (the server is small): web-management, web-docs, web-testing. `management.dev`, `docs.dev` and `testing.dev` have DNS records but no site yet.

## Files

| In the repo | On the server |
|---|---|
| `deploy/dev/docker-compose.yml` | `/opt/buyootna/docker-compose.yml` |
| `deploy/dev/nginx/buyootna-dev.conf` | `/etc/nginx/sites-available/buyootna-dev.conf` (linked in `sites-enabled`) |
| (never committed) | `/opt/buyootna/.env.api`, `/opt/buyootna/.env.postgres` (mode 600) |
| | `/opt/buyootna/.deployed`: the SHA running now; `.deployed.previous` |

`.env.api` holds the dev values from the table in `environments.md`: `APP_ENV=development`, `MESSAGING_ALLOWLIST`, the dev database URL (`postgres:5432`), the dev buckets, the Tap test key, and so on. Names only here; the values live on the server.

## Images

Nothing is built on this server. `.github/workflows/images.yml` builds on every push to `dev` and pushes these images to GHCR (private):

- `ghcr.io/dn-technologies/buyootna-api:<sha12>`, the same image production will use;
- `ghcr.io/dn-technologies/buyootna-web-<app>:dev-<sha12>`, built with `NEXT_PUBLIC_API_URL=https://api.dev.buyootna.com`.

The server pulls with a read-only GHCR token (`docker login ghcr.io`, a token with `read:packages`).

## Deploying by hand (until the automatic deploy, phase 4)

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

Seed and demo data only. **Never** copy production data here. Seed with `docker compose run --rm api npx ts-node prisma/seeds/seed.ts`, or from the testing portal once it runs on dev.

## Logs

`docker compose logs -f api` (or any service). Errors also go to Sentry, environment `development`.
