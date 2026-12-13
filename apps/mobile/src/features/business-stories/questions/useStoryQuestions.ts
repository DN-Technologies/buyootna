import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  type AnswerMode,
  type InboxTab,
  storyQuestionsService,
} from '@/shared/api/storyQuestions.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { QUESTIONS_TEXT } from './strings';

const status = (error: unknown) =>
  (error as { response?: { status?: number } })?.response?.status;

/** Business Stories C3: «الأسئلة» on one author's stories, and asking. */
export function useStoryQuestions(
  storyIds: string[],
  enabled: boolean,
  notify: (message: string) => void,
) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const key = ['stories', 'questions', identityId, storyIds.join(',')];
  const query = useQuery({
    queryKey: key,
    queryFn: () => storyQuestionsService.forStories(storyIds),
    enabled: enabled && !!identityId && storyIds.length > 0,
    staleTime: 30_000,
  });
  const ask = useMutation({
    mutationFn: ({ storyId, body }: { storyId: string; body: string }) =>
      storyQuestionsService.ask(storyId, body),
    onSuccess: () => notify(QUESTIONS_TEXT.sent),
    onError: (error) => {
      const code = status(error);
      notify(
        code === 429
          ? QUESTIONS_TEXT.tooMany
          : code === 409
            ? QUESTIONS_TEXT.closed
            : QUESTIONS_TEXT.askFailed,
      );
      if (code === 409) void queryClient.invalidateQueries({ queryKey: key });
    },
  });
  return {
    stateOf: (storyId: string) => (query.data ?? []).find((s) => s.storyId === storyId) ?? null,
    ask: (storyId: string, body: string, onSent: () => void) =>
      ask.mutate({ storyId, body }, { onSuccess: onSent }),
    asking: ask.isPending,
  };
}

/** «أسئلة وأجوبة» on one story (while its sheet is open). */
export function usePublicAnswers(storyId: string | null) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: ['stories', 'public-answers', identityId, storyId],
    queryFn: () => storyQuestionsService.publicAnswers(storyId as string),
    enabled: !!identityId && !!storyId,
  });
}

const inboxKey = (identityId: string | undefined) => ['business-stories', 'questions', identityId];

/** The business's «الأسئلة» inbox, one tab, paged. */
export function useQuestionsInbox(tab: InboxTab) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useInfiniteQuery({
    queryKey: [...inboxKey(identityId), tab],
    queryFn: ({ pageParam }) => storyQuestionsService.inbox(tab, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!identityId,
  });
}

/** Answering and hiding; the inbox (every tab) and story counts refresh. */
export function useQuestionActions(notify: (message: string) => void) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: inboxKey(identityId) });
    void queryClient.invalidateQueries({ queryKey: ['stories', 'questions'] });
  };
  const answer = useMutation({
    mutationFn: (v: { id: string; mode: AnswerMode; answer: string }) =>
      storyQuestionsService.answer(v.id, v.mode, v.answer),
    onSuccess: () => {
      notify(QUESTIONS_TEXT.answeredToast);
      refresh();
    },
    onError: (error) => {
      notify(
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          QUESTIONS_TEXT.answerFailed,
      );
      refresh();
    },
  });
  const hide = useMutation({
    mutationFn: (id: string) => storyQuestionsService.hide(id),
    onSuccess: () => {
      notify(QUESTIONS_TEXT.hiddenToast);
      refresh();
    },
    onError: () => notify(QUESTIONS_TEXT.answerFailed),
  });
  return { answer, hide };
}
