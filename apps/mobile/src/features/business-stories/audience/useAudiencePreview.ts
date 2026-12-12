import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { storyAudienceService } from '@/shared/api/storyAudience.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { audienceBody, type StoryAudienceChoice } from './audience';

const DEBOUNCE_MS = 400;

/**
 * Business Stories A5: the live «سيرى القصة n» for the sheet's current
 * choice, asked again (debounced) as it changes. Nothing for «الجميع» or
 * «عملاء محددون» with nothing picked yet.
 */
export function useAudiencePreview(choice: StoryAudienceChoice, enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const request = audienceBody(choice).audience;
  const key = JSON.stringify(request ?? null);
  const [debounced, setDebounced] = useState(key);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(key), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [key]);

  const ready =
    !!request &&
    (request.mode === 'ALL_CLIENTS' ||
      (request.clientIds?.length ?? 0) + (request.listIds?.length ?? 0) > 0);
  const query = useQuery({
    queryKey: ['company-clients', 'audience-preview', identityId, debounced],
    queryFn: () => storyAudienceService.preview(JSON.parse(debounced)),
    enabled: enabled && ready && !!identityId && debounced === key,
    placeholderData: (previous) => previous,
    staleTime: 30_000,
  });
  return {
    preview: ready ? query.data : undefined,
    isLoading: ready && (query.isFetching || debounced !== key),
    isError: query.isError,
  };
}
