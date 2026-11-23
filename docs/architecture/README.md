# Buyootna architecture (big picture)

- `buyootna-architecture.excalidraw` — open at https://excalidraw.com (menu → Open) or with the Excalidraw VS Code extension; edit and save back here.
- `buyootna-architecture-preview.png` — a plain preview for GitHub.

Covers: the clients (Expo mobile app, Next.js web apps), the production server (Docker Compose: Nginx, NestJS API with Socket.IO chat and cron, PostgreSQL 17 + backups), the external services (S3, CloudFront — ready, off — Twilio, Resend, Expo Push, Tap, Google/Apple sign-in, Mapbox, Sentry, EAS Update) and delivery (GitHub → CI → CD over Tailscale/SSH, OTA).

Update it when a piece is added or removed (e.g. CloudFront turned on).
