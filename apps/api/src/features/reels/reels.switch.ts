import type { FeatureFlagsService } from '../feature-flags/feature-flags.service';

/** The feature flag that opens reels (admin → «مفاتيح الميزات»). */
export const REELS_FLAG = 'reels';

/**
 * The old env switch, kept while reels moves to the `reels` feature flag:
 * REELS_ENABLED=true opens reels to everyone; otherwise only the accounts in
 * REELS_TESTER_USER_IDS (comma-separated) get in. Read on every request, from
 * the server's apps/api/.env, so changing it needs an API restart.
 */
export function reelsEnabledFor(
  userId: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (env.REELS_ENABLED === 'true') return true;
  if (!userId) return false;
  return (env.REELS_TESTER_USER_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .includes(userId);
}

/**
 * Whether reels are open to this caller: the `reels` feature flag OR the old
 * env switch. Either one opens it, so moving to the flag never closes reels
 * for anyone who has it today. Once the flag matches the env on a server,
 * REELS_ENABLED / REELS_TESTER_USER_IDS can be removed there
 * (docs/architecture/feature-flags.md).
 */
export async function reelsOpenFor(
  flags: FeatureFlagsService,
  userId: string | undefined,
): Promise<boolean> {
  if (reelsEnabledFor(userId)) return true;
  return flags.isEnabled(REELS_FLAG, userId ?? null);
}
