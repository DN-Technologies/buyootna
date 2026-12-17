import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { StoryAudienceChoice } from '@/features/business-stories/audience/audience';
import { storyListingsService } from '@/shared/api/storyListings.service';

/**
 * Business Stories B5 in the composer: the drop the story will show (its
 * prices are the server's), and «للمهتمين سابقاً فقط», which makes it private.
 * For everyone unless the author asks (owner). `propertyId` is null when
 * the story isn't about a drop, or another ad was linked since.
 */
export function usePriceDropStory({
  propertyId,
  audience,
  setAudience,
  everyone,
}: {
  propertyId: string | null;
  audience: StoryAudienceChoice;
  setAudience: (choice: StoryAudienceChoice) => void;
  everyone: StoryAudienceChoice;
}) {
  const [removed, setRemoved] = useState(false);
  const [interestedChoice, setInterestedChoice] = useState<StoryAudienceChoice | null>(null);
  const on = !!propertyId && !removed;
  const { data } = useQuery({
    queryKey: ['business-stories', 'price-drop', propertyId],
    queryFn: () => storyListingsService.priceDrop(propertyId as string),
    enabled: on,
    staleTime: 0,
  });
  const drop = on ? (data?.drop ?? null) : null;
  const clientIds = data?.interestedClientIds ?? [];
  // Still exactly this choice (the audience sheet may have changed it since)
  const onlyInterested = !!interestedChoice && audience === interestedChoice;

  return {
    percent: drop?.percent ?? null,
    remove: () => {
      setRemoved(true);
      if (onlyInterested) setAudience(everyone);
    },
    interested:
      drop && clientIds.length > 0
        ? {
            count: clientIds.length,
            on: onlyInterested,
            onToggle: () => {
              if (onlyInterested) {
                setAudience(everyone);
                return;
              }
              const choice: StoryAudienceChoice = { mode: 'SELECTED', clientIds };
              setInterestedChoice(choice);
              setAudience(choice);
            },
          }
        : null,
  };
}
