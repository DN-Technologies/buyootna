import { useRouter } from 'expo-router';

import { chatService } from '@/shared/api/chat.service';
import { storiesService } from '@/shared/api/stories.service';
import { t } from '@/shared/i18n';

import type { StoryAuthorStories, ViewerStory } from '../types';

const serverMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: unknown } } })
    ?.response?.data?.message;
  return typeof message === 'string' ? message : null;
};

/**
 * What can be done with the story on screen: reply to its author in chat
 * (about the linked listing, if any), report it, or delete it (the author's
 * own).
 */
export function useStoryActions({
  author,
  current,
  afterDelete,
  setReplying,
  notify,
}: {
  author: StoryAuthorStories | undefined;
  current: ViewerStory | undefined;
  afterDelete: () => Promise<unknown>;
  // The viewer pauses the story while a reply opens the chat
  setReplying: (replying: boolean) => void;
  // A short message shown inside the viewer: the app's alert would open
  // behind it (the viewer is a full-screen native screen)
  notify: (message: string) => void;
}) {
  const router = useRouter();

  const reply = async () => {
    if (!author || !current) return;
    setReplying(true);
    try {
      const conversation = await chatService.createConversation(
        author.author.identityId,
        current.property?.id,
      );
      router.push({
        pathname: '/chat/[id]',
        params: {
          id: conversation.id,
          // Quoted on the message; a video's playable file never goes to chat
          storyId: current.id,
          storyMediaType: current.mediaType,
          storyThumbnail:
            (current.mediaType === 'VIDEO'
              ? current.posterUrl
              : current.mediaUrl) ?? '',
          storyAuthorId: author.author.identityId,
        },
      });
    } catch (error) {
      notify(serverMessage(error) ?? t('bstories.leads.chatFailed'));
    } finally {
      setReplying(false);
    }
  };

  const report = async (reason: string, description?: string) => {
    if (!current) return;
    try {
      await storiesService.report(current.id, reason, description);
      notify(t('stories.reportSent'));
    } catch (error) {
      notify(serverMessage(error) ?? t('stories.reportFailed'));
    }
  };

  const remove = async () => {
    if (!current) return;
    try {
      await storiesService.remove(current.id);
      await afterDelete();
    } catch (error) {
      notify(serverMessage(error) ?? t('stories.deleteFailed'));
    }
  };

  return { reply, report, remove };
}
