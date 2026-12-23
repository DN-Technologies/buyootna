import type { ProviderStatus } from '@prisma/client';

/**
 * «موثّق» on a provider: Buyootna checked their identity (civil ID and
 * selfie, by an admin). It never means "clean record". It needs an approved
 * profile and an approved ID check whose civil ID hasn't expired; on expiry
 * the badge goes by itself (read time, no job) until a new check is
 * approved.
 */
export type ProviderBadge =
  // Approved, civil ID valid
  | 'VERIFIED'
  // Approved, but the civil ID on file has expired
  | 'EXPIRED'
  // Not approved (yet)
  | 'NONE';

export function providerBadge(
  status: ProviderStatus,
  check: { status: ProviderStatus; civilIdExpiry: Date | null } | null,
  now = new Date(),
): ProviderBadge {
  if (status !== 'APPROVED' || check?.status !== 'APPROVED') return 'NONE';
  if (!check.civilIdExpiry || check.civilIdExpiry.getTime() <= now.getTime())
    return 'EXPIRED';
  return 'VERIFIED';
}
