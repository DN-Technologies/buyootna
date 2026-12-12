# Buyootna architecture (big picture)

- `buyootna-architecture.excalidraw` — open at https://excalidraw.com (menu → Open) or with the Excalidraw VS Code extension; edit and save back here.
- `buyootna-architecture-preview.png` — a plain preview for GitHub.

Covers, with service logos: the clients (mobile stack and personas, the seven web apps), the edge (DNS, Nginx), the API split into its domains (identity, marketplace, services, money, social & media, trust & safety, platform, scheduled jobs), the data layer, the external services, delivery, and five numbered key flows (upload, chat, codes, payments, release).

In short: the clients (Expo mobile app, Next.js web apps), the production server (Docker Compose: Nginx, NestJS API with Socket.IO chat and cron, PostgreSQL 17 + backups), the external services (S3, CloudFront — ready, off — Twilio, Resend, Expo Push, Tap, Google/Apple sign-in, Mapbox, Sentry, EAS Update) and delivery (GitHub → CI → CD over Tailscale/SSH, OTA).

Update it when a piece is added or removed (e.g. CloudFront turned on).

## Feature plans

- [`../business-stories/`](../business-stories/README.md) — Business Stories (audiences, leads, campaigns, team for companies and offices): vision, spec, architecture, data model, UX, roadmap, progress, decisions.
