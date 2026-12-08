import { useState } from 'react';

import { useStoryDetails } from '@/features/business-stories/details/useStoryDetails';
import { useStoryInterest } from '@/features/business-stories/interest/useStoryInterest';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';

import type { StoryAuthorStories } from '../types';

/**
 * Business Stories in the viewer, on someone else's stories and with the
 * `business-stories` flag on: «مهتم» (C1) and «اطلب تفاصيل» (C2). `on` is
 * false otherwise, and nothing is asked for.
 */
export function useStoryViewerBusiness(params: {
  author: StoryAuthorStories | null | undefined;
  isMine: boolean;
  notify: (message: string) => void;
}) {
  const flagOn = useFeatureFlag('business-stories');
  const on = flagOn && !params.isMine;
  const interest = useStoryInterest(
    (params.author?.stories ?? []).map((s) => s.id),
    on,
    params.notify,
  );
  // The «اطلب تفاصيل» sheet's number is asked for only while it is open
  const [detailsOpen, setDetailsOpen] = useState(false);
  const details = useStoryDetails(detailsOpen, params.notify);
  const { displayName } = useIdentity();
  return { on, interest, details, detailsOpen, setDetailsOpen, displayName };
}

export type StoryViewerBusiness = ReturnType<typeof useStoryViewerBusiness>;
