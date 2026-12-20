import { useQuery } from '@tanstack/react-query';

import {
  type StoryAudienceChoice,
  withMatch,
} from '@/features/business-stories/audience/audience';
import { listingMatchesService } from '@/shared/api/listingMatches.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

/**
 * Business Stories D2 in the composer: the clients the linked ad suits, and
 * those picked for the story's audience. `propertyId` is null without an ad
 * (or with the flag off): nothing is asked then.
 */
export function useMatchStory({
  propertyId,
  audience,
  setAudience,
}: {
  propertyId: string | null;
  audience: StoryAudienceChoice;
  setAudience: (choice: StoryAudienceChoice) => void;
}) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const { data } = useQuery({
    // Under the client book: a change there asks again
    queryKey: ['company-clients', 'matches', identityId, propertyId],
    queryFn: () => listingMatchesService.get(propertyId as string),
    enabled: !!propertyId && !!identityId,
    staleTime: 0,
  });
  return {
    found: propertyId ? data : undefined,
    picked: audience.match?.clientIds,
    pick: (clientIds: string[]) =>
      setAudience(
        withMatch(audience, propertyId && clientIds.length ? { propertyId, clientIds } : null),
      ),
  };
}
