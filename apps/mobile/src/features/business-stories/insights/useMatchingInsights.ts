import { useQuery } from '@tanstack/react-query';

import { matchingInsightsService } from '@/shared/api/matchingInsights.service';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { useAuthStore } from '@/shared/store/useAuthStore';

/** D3: asked for only with the flag on; under the client book's key. */
export function useMatchingInsights() {
  const on = useFeatureFlag('business-stories');
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: ['company-clients', 'matching-insights', identityId],
    queryFn: matchingInsightsService.get,
    enabled: on && !!identityId,
    staleTime: 0,
  });
}
