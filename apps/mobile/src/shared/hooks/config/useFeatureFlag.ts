import { useQuery } from '@tanstack/react-query';

import { featureFlagsService } from '@/shared/api/featureFlags.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

// Per account: a flag can be on for testers or a share of accounts only
export const featureFlagsKey = (userId: string | null) =>
  ['featureFlags', userId] as const;

/**
 * Every flag for the signed-in account (docs/architecture/feature-flags.md).
 * Loaded once and refreshed every few minutes; while loading, offline or on
 * any error every flag reads OFF, so an unfinished feature never shows by
 * accident.
 */
export function useFeatureFlags() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  return useQuery({
    queryKey: featureFlagsKey(userId),
    queryFn: featureFlagsService.get,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

/** Whether `key` is on for this account. Unknown, loading or failed: false. */
export function useFeatureFlag(key: string): boolean {
  const { data } = useFeatureFlags();
  return data?.[key] === true;
}
