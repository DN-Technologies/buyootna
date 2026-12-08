import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type StoryPoll, storyPollsService } from '@/shared/api/storyPolls.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { POLL_TEXT } from './strings';

/**
 * Business Stories B2: the polls on one author's stories as the viewer
 * sees them, and voting. A tap shows as voted at once; the server's answer
 * (with the results, if shown) replaces it, or it goes back on failure.
 */
export function useStoryPolls(
  storyIds: string[],
  enabled: boolean,
  notify: (message: string) => void,
) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const key = ['stories', 'polls', identityId, storyIds.join(',')];
  const query = useQuery({
    queryKey: key,
    queryFn: () => storyPollsService.forStories(storyIds),
    enabled: enabled && !!identityId && storyIds.length > 0,
    staleTime: 30_000,
  });
  const polls = query.data ?? [];

  const replace = (poll: StoryPoll) =>
    queryClient.setQueryData<StoryPoll[]>(key, (old) =>
      (old ?? []).map((p) => (p.storyId === poll.storyId ? poll : p)),
    );

  const mutation = useMutation({
    mutationFn: ({ storyId, option }: { storyId: string; option: number }) =>
      storyPollsService.vote(storyId, option),
    onMutate: async ({ storyId, option }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<StoryPoll[]>(key) ?? [];
      const poll = before.find((p) => p.storyId === storyId);
      if (poll) replace({ ...poll, myVote: option });
      return { before };
    },
    onSuccess: (poll) => {
      replace(poll);
      if (!poll.mine && poll.counts === null) notify(POLL_TEXT.hiddenResults);
    },
    onError: (_error, _vars, context) => {
      queryClient.setQueryData(key, context?.before ?? []);
      notify(POLL_TEXT.failed);
    },
  });

  return {
    pollOf: (storyId: string) => polls.find((p) => p.storyId === storyId) ?? null,
    vote: (storyId: string, option: number) => {
      const poll = polls.find((p) => p.storyId === storyId);
      // One vote, never changed; the author doesn't vote
      if (!poll || poll.mine || poll.myVote !== null || mutation.isPending) return;
      mutation.mutate({ storyId, option });
    },
  };
}

/** «المصوّتون» on one of the author's own stories, paged. */
export function usePollVoters(storyId: string | null) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useInfiniteQuery({
    queryKey: ['stories', 'poll-voters', identityId, storyId],
    queryFn: ({ pageParam }) => storyPollsService.voters(storyId as string, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!identityId && !!storyId,
  });
}
