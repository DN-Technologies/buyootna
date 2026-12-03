import * as Sentry from '@sentry/nestjs';

import { appEnv } from './core/environment/app-env';

// Error reporting (docs/architecture/environments.md). Loaded first in
// main.ts, before Nest, so Sentry can hook into it. Off unless SENTRY_DSN
// is set, so a server without it behaves exactly as before. Errors are
// tagged with APP_ENV, so the development server's never mix with
// production's, and with the build's commit.
const dsn = process.env.SENTRY_DSN?.trim();
if (dsn) {
  Sentry.init({
    dsn,
    environment: appEnv(),
    release: process.env.GIT_SHA || undefined,
    // Errors only: no performance tracing (cost, and request bodies)
    tracesSampleRate: 0,
  });
}
