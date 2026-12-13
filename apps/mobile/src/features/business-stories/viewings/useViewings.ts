import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { chatService } from '@/shared/api/chat.service';
import { type ViewingAvailability, viewingsService } from '@/shared/api/viewings.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { VIEWINGS_TEXT } from './strings';

const serverMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data
    ?.message;
  return typeof message === 'string' ? message : null;
};

/**
 * Business Stories B3: a story's free slots (while the sheet is open), and
 * booking one; the chat with the business opens on the request.
 */
export function useStoryViewing(storyId: string | null, notify: (message: string) => void) {
  const router = useRouter();
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const key = ['stories', 'viewing-slots', identityId, storyId];
  const slots = useQuery({
    queryKey: key,
    queryFn: () => viewingsService.slots(storyId as string),
    enabled: !!identityId && !!storyId,
    staleTime: 0,
  });
  const book = useMutation({
    mutationFn: (scheduledAt: string) => viewingsService.book(storyId as string, scheduledAt),
    onSuccess: ({ conversationId }) => {
      notify(VIEWINGS_TEXT.sent);
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } } as never);
    },
    onError: (error) => {
      notify(serverMessage(error) ?? VIEWINGS_TEXT.failed);
      // A slot taken meanwhile: show what's still free
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
  // No hours set: talk about a time in the chat instead
  const chatInstead = async (businessIdentityId: string, propertyId?: string) => {
    try {
      const { id } = await chatService.createConversation(businessIdentityId, propertyId);
      router.push({ pathname: '/chat/[id]', params: { id } } as never);
    } catch (error) {
      notify(serverMessage(error) ?? VIEWINGS_TEXT.failed);
    }
  };
  return { slots, book, chatInstead };
}

/** The business's own weekly viewing hours. */
export function useViewingHours() {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const key = ['business-stories', 'viewing-hours', identityId];
  const hours = useQuery({
    queryKey: key,
    queryFn: viewingsService.availability,
    enabled: !!identityId,
  });
  const save = useMutation({
    mutationFn: (body: ViewingAvailability) => viewingsService.setAvailability(body),
    onSuccess: (data) => queryClient.setQueryData(key, data),
  });
  return { hours, save };
}
