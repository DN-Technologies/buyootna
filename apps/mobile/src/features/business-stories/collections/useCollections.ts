import { useQuery } from '@tanstack/react-query';

import { collectionsService } from '@/shared/api/collections.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

export const COLLECTIONS_KEY = 'story-collections';

/** The studio's «المجموعات» (flag on only). */
export function useCollections(enabled: boolean) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [COLLECTIONS_KEY, identityId],
    queryFn: collectionsService.list,
    enabled: enabled && !!identityId,
  });
}
