# Setting up a server for Buyootna

How the development server was set up (2026-12-03), step by step, so it can be repeated on another machine. Production's server predates this and differs (it builds images itself; see `docs/ai/release-policy.md`). Run every step as root unless noted, and read before running: the dev server is **shared** with another project.

## 0. Look first (read-only)

```sh
cat /etc/os-release; nproc; free -h; df -h /; swapon --show
docker ps; ss -tlnp; ufw status; ls /opt /etc/nginx/sites-enabled
journalctl -u ssh --since "-14 days" | grep Accepted   # who logs in, from where
```

Anything already running (another project, a host nginx on 80/443) decides the layout. On the dev server, hawaleak runs in Docker with nginx on the host. Buyootna therefore uses its own compose project, ports on `127.0.0.1` only, and its own nginx file.

## 1. Deploy user and folder

```sh
useradd -m -s /bin/bash deploy && usermod -aG docker deploy
mkdir -p /opt/buyootna/backups && chown -R deploy:deploy /opt/buyootna
```

## 2. Tailscale

```sh
curl -fsSL https://tailscale.com/install.sh | sh
tailscale up --hostname=buyootna-dev      # open the printed link, approve in the tailnet
tailscale ip -4                           # → DEV_SSH_HOST
```

CI joins as `tag:ci` (`TS_OAUTH_CLIENT_ID` / `TS_OAUTH_SECRET`, repository secrets). The tailnet's ACL must let `tag:ci` reach the server's port 22.

## 3. Firewall (with a safety net)

Use your real IP, and keep Hostinger's console range (169.254.0.0/16). The last two lines switch the firewall off again in 5 minutes unless cancelled. Cancel only after a **new** SSH session works.

```sh
ufw --force reset
ufw default deny incoming; ufw default allow outgoing
ufw allow 80/tcp; ufw allow 443/tcp
ufw allow in on tailscale0
ufw allow from <your IP> to any port 22 proto tcp
ufw allow from 169.254.0.0/16 to any port 22 proto tcp
nohup sh -c "sleep 300; ufw --force disable" >/dev/null 2>&1 & echo $! > /tmp/ufw-deadman.pid
ufw --force enable
# new terminal: ssh root@<server> works → kill $(cat /tmp/ufw-deadman.pid)
```

Docker publishes ports around ufw, so publish only on `127.0.0.1`.

## 4. CI's deploy key

Generate the key off the server and keep the private half only in GitHub:

```sh
ssh-keygen -t ed25519 -N "" -C github-actions-deploy-dev -f ./devdeploy
# on the server, one line in /home/deploy/.ssh/authorized_keys (dirs 700, file 600, owner deploy):
from="100.64.0.0/10",no-port-forwarding,no-agent-forwarding,no-X11-forwarding ssh-ed25519 AAAA… github-actions-deploy-dev
gh secret set DEV_SSH_KEY  --env development < ./devdeploy && rm ./devdeploy
gh secret set DEV_SSH_HOST --env development -b <tailscale ip>
gh secret set DEV_SSH_USER --env development -b deploy
```

## 5. nginx and certificates

DNS A records first: `dev`, `api.dev`, `companies.dev`, `offices.dev`, `admin.dev` (`.buyootna.com`) → the server's IP.

```sh
cp deploy/dev/nginx/buyootna-dev.conf /etc/nginx/sites-available/
ln -s /etc/nginx/sites-available/buyootna-dev.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx --non-interactive --redirect --cert-name dev.buyootna.com \
  -d dev.buyootna.com -d api.dev.buyootna.com -d companies.dev.buyootna.com \
  -d offices.dev.buyootna.com -d admin.dev.buyootna.com
```

## 6. The stack's files (`/opt/buyootna`, owner deploy)

- `docker-compose.yml` ← `deploy/dev/docker-compose.yml`
- `.env.postgres` (mode 600): `POSTGRES_USER`, `POSTGRES_PASSWORD` (generate with `openssl rand -hex 24`), `POSTGRES_DB`
- `.env.api` (mode 600): the development column of `docs/architecture/environments.md`. Generate `JWT_SECRET`, `DOCS_JWT_SECRET` and `TESTING_JWT_SECRET` with `openssl rand -hex 48`, never reusing production's. `DATABASE_URL`/`DIRECT_URL` point at `postgres:5432`. Never print the file.

## 7. First deploy

Run **Actions → Deploy Dev → Run workflow** (or merge into `dev`). Check:

```sh
curl -s https://api.dev.buyootna.com/health    # environment development, commit = the run's SHA
cd /opt/buyootna && docker compose ps
```

## 8. Data

Seed only (never production data):

```sh
cd /opt/buyootna && docker compose run --rm api npx ts-node prisma/seeds/seed.ts
```
