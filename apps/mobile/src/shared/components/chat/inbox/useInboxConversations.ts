import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect } from 'react';

import { useChatLiveSignals } from '@/shared/hooks/chat/useChatLiveSignals';
import { usePullToRefresh } from '@/shared/hooks/device/usePullToRefresh';
import { useReloadOnResume } from '@/shared/hooks/device/useReloadOnResume';
import { socketService } from '@/shared/services/socket.service';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useChatLiveStore } from '@/shared/store/useChatLiveStore';
import { useChatStore } from '@/shared/store/useChatStore';

/**
 * The inbox's chats, kept current: loaded on every focus and on coming back
 * to the app, updated live from the socket (new messages, read ticks), with
 * pull-to-refresh and who is online or typing. `archived`: those of
 * «المؤرشفة» instead.
 */
export function useInboxConversations(list: 'main' | 'archived' = 'main') {
  const archived = list === 'archived';
  const token = useAuthStore((state) => state.token);
  const conversations = useChatStore((state) =>
    archived ? state.archivedConversations : state.conversations,
  );
  const loadConversations = useChatStore((state) =>
    archived ? state.loadArchived : state.loadConversations,
  );
  const loadMore = useChatStore((state) =>
    archived ? state.loadMoreArchived : state.loadMoreConversations,
  );
  const isLoadingMore = useChatStore(
    (state) =>
      archived ? state.isLoadingMoreArchived : state.isLoadingMoreConversations,
  );
  const hasMore = useChatStore((state) =>
    archived ? state.hasMoreArchived : state.hasMoreConversations,
  );
  const page = useChatStore((state) =>
    archived ? state.archivedPage : state.conversationsPage,
  );
  const receiveMessage = useChatStore((state) => state.receiveMessage);
  const isLoading = useChatStore((state) =>
    archived ? state.isLoadingArchived : state.isLoadingConversations,
  );

  // Back from another app: pick up chats that changed meanwhile
  useReloadOnResume(() => loadConversations());
  const pullToRefresh = usePullToRefresh(
    useCallback(() => loadConversations(true), [loadConversations]),
  );

  // "متصل" dots and "يكتب الان..." rows
  useChatLiveSignals();
  const onlineByIdentity = useChatLiveStore((state) => state.onlineByIdentity);
  const typingByConversation = useChatLiveStore(
    (state) => state.typingByConversation,
  );

  // Refetch on every focus (not just first mount) so a conversation started
  // elsewhere (e.g. contacting a company/office from a property page) shows
  // up here immediately when the user navigates back to this screen, even
  // if it's still mounted from an earlier visit in the stack.
  useFocusEffect(
    useCallback(() => {
      if (token) {
        loadConversations();
      }
    }, [token, loadConversations]),
  );

  useEffect(() => {
    if (!token) return;

    // Listen for socket events to update unread count / last message dynamically
    const unsubscribe = socketService.onConversationUpdated((data) => {
      receiveMessage(data.conversationId, data.lastMessage);
      // A chat not loaded (an old one, or new): it belongs at the top now.
      // An archived one isn't on the main list: that load brings the
      // «المؤرشفة» row's new number
      const state = useChatStore.getState();
      const has = (chats: typeof state.conversations) =>
        chats.some((c) => c.id === data.conversationId);
      if (
        !has(state.conversations) &&
        !(archived && has(state.archivedConversations))
      ) {
        loadConversations();
      }
    });
    // The other person received / read a chat: the tick on my last message
    const unsubscribeReceipt = socketService.onConversationReceipt((receipt) =>
      useChatStore.getState().applyReceipt(receipt),
    );

    return () => {
      unsubscribe();
      unsubscribeReceipt();
    };
  }, [token, receiveMessage, loadConversations, archived]);

  return {
    token,
    conversations,
    isLoading,
    loadMore,
    isLoadingMore,
    hasMore,
    page,
    pullToRefresh,
    onlineByIdentity,
    typingByConversation,
  };
}
