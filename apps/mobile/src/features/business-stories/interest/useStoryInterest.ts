import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { storyInterestService } from '@/shared/api/storyInterest.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { INTEREST_TEXT } from './strings';

const status = (error: unknown) =>
  (error as { response?: { status?: number } })?.response?.status;

/**
 * Business Stories C1: «مهتم» on one author's stories as the viewer sees
 * them. Taps show at once (optimistic) and go back if the server refuses.
 */
export function useStoryInterest(
  storyIds: string[],
  enabled: boolean,
  notify: (message: string) => void,
) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const key = ['stories', 'interest', identityId, storyIds.join(',')];
  const query = useQuery({
    queryKey: key,
    queryFn: () => storyInterestService.mine(storyIds),
    enabled: enabled && !!identityId && storyIds.length > 0,
    staleTime: 60_000,
  });
  const mine = new Set(query.data ?? []);

  const mutation = useMutation({
    mutationFn: ({ storyId, on }: { storyId: string; on: boolean }) =>
      on ? storyInterestService.express(storyId) : storyInterestService.withdraw(storyId),
    onMutate: async ({ storyId, on }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<string[]>(key) ?? [];
      queryClient.setQueryData<string[]>(
        key,
        on ? [...new Set([...before, storyId])] : before.filter((id) => id !== storyId),
      );
      return { before };
    },
    onError: (error, _vars, context) => {
      queryClient.setQueryData(key, context?.before ?? []);
      notify(status(error) === 429 ? INTEREST_TEXT.tooMany : INTEREST_TEXT.failed);
    },
  });

  return {
    isInterested: (storyId: string) => mine.has(storyId),
    // On, then the confirmation; again to take it back
    toggle: (storyId: string, business: string) => {
      const on = !mine.has(storyId);
      mutation.mutate({ storyId, on });
      notify(on ? INTEREST_TEXT.sent(business) : INTEREST_TEXT.withdrawn);
    },
  };
}

/** «المهتمون» for one of the author's own stories. */
export function useInterestedPeople(storyId: string | null, enabled: boolean) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: ['stories', 'interested', identityId, storyId],
    queryFn: () => storyInterestService.interested(storyId as string),
    enabled: enabled && !!identityId && !!storyId,
  });
}
