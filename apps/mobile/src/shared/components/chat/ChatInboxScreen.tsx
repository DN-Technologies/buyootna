import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GuestEmptyState from '@/shared/components/auth/GuestEmptyState';
import EmptyChatState from '@/shared/components/chat/EmptyChatState';
import ChatListSkeleton from '@/shared/components/skeletons/ChatSkeleton';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import UndoToast from '@/shared/components/ui/UndoToast';
import { useArchiveChat } from '@/shared/hooks/chat/useArchiveChat';
import { useConversationSearch } from '@/shared/hooks/chat/useConversationSearch';
import { t } from '@/shared/i18n';
import { useChatStore } from '@/shared/store/useChatStore';

import ArchiveChoiceSheet from './ArchiveChoiceSheet';
import ArchivedRow from './inbox/ArchivedRow';
import InboxChatList from './inbox/InboxChatList';
import InboxHeader from './inbox/InboxHeader';
import { chatsForTab, type InboxTab } from './inbox/inboxRow';
import InboxToolbar from './inbox/InboxToolbar';
import { useInboxConversations } from './inbox/useInboxConversations';

interface ChatInboxScreenProps {
  // 'tab': a bottom-tab screen (company, office): no back arrow, and room
  // under the list for the floating tab bar
  variant?: 'screen' | 'tab';
}

/**
 * "محادثاتي" (Figma 9191:26630): one chats list for every account type.
 * Under the title, 🔍, the الكل / غير المقروء pill and «+»; «+» or 🔍 turns
 * that row into the search field and ✕ back (9191:32180). Search runs on the
 * server (name, ad, message text); the tabs filter what is loaded. The parts
 * live in inbox/.
 */
export default function ChatInboxScreen({
  variant = 'screen',
}: ChatInboxScreenProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<InboxTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);

  const inbox = useInboxConversations();
  // Searched on the server (name, ad title, message text)
  const { results: searchResults, isSearching } =
    useConversationSearch(searchQuery);

  // Null while the server has the archive off: nothing about it shows
  const archived = useChatStore((state) => state.archivedSummary);
  const { start: startArchive, sheet, toast } = useArchiveChat();

  const { hasMore, isLoading, loadMore, page } = inbox;
  const chats = chatsForTab(inbox.conversations, activeTab);
  // «غير المقروء» with none among the loaded chats: look in the older ones
  // before saying there are none. Once per page, so a failed load isn't
  // retried in a loop
  const lookFurther = activeTab === 'UNREAD' && hasMore && chats.length === 0;
  useEffect(() => {
    if (lookFurther) void loadMore();
  }, [lookFurther, loadMore, page, isLoading]);

  const header = (
    <InboxHeader onBack={variant === 'screen' ? () => router.back() : undefined} />
  );

  if (!inbox.token) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <ContentContainer className="flex-1">
          {header}
          <GuestEmptyState
            icon="message-square"
            title={t('chat.inbox.guestTitle')}
            description={t('chat.inbox.guestBody')}
          />
        </ContentContainer>
      </SafeAreaView>
    );
  }

  const listProps = {
    onlineByIdentity: inbox.onlineByIdentity,
    typingByConversation: inbox.typingByConversation,
    onOpen: (id: string) => router.push(`/chat/${id}`),
    bottomPadding: variant === 'tab' ? 120 : 40,
  };

  return (
    <SafeAreaView
      className="flex-1 bg-white"
      edges={variant === 'tab' ? ['top'] : undefined}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ContentContainer className="flex-1">
          {header}

          <InboxToolbar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            isSearching={isSearchActive}
            onSearchingChange={setIsSearchActive}
            query={searchQuery}
            onQueryChange={setSearchQuery}
          />

          {isSearchActive ? (
            <InboxChatList
              {...listProps}
              chats={searchResults}
              persistTaps
              tagArchived={!!archived}
              empty={
                searchQuery.trim() && !isSearching ? (
                  <Text
                    testID="chat-search-empty"
                    className="py-8 text-center font-cairo text-[14px] text-[#94A3B8]"
                  >
                    {t('officeApp.noResults')}
                  </Text>
                ) : null
              }
            />
          ) : (inbox.isLoading && inbox.conversations.length === 0) ||
            (lookFurther && inbox.isLoadingMore) ? (
            <ChatListSkeleton count={6} />
          ) : (
            <InboxChatList
              {...listProps}
              chats={chats}
              header={
                activeTab === 'ALL' && archived && archived.total > 0 ? (
                  <ArchivedRow
                    unreadChats={archived.unreadChats}
                    onPress={() => router.push('/chat/archived')}
                  />
                ) : null
              }
              action={
                archived ? { label: t('chat.archive.short'), run: startArchive } : undefined
              }
              empty={
                // Every chat is in «المؤرشفة» (shown above): not «لا توجد
                // محادثات», which read as if they were gone (QA)
                archived && archived.total > 0 ? (
                  <Text
                    testID="chat-all-archived"
                    className="py-10 text-center font-cairo text-[14px] leading-[22px] text-[#94A3B8]"
                  >
                    {activeTab === 'UNREAD'
                      ? t('chat.inbox.noUnread')
                      : t('chat.inbox.allArchived')}
                  </Text>
                ) : activeTab === 'UNREAD' && inbox.conversations.length > 0 ? (
                  <Text
                    testID="chat-unread-empty"
                    className="py-10 text-center font-cairo text-[14px] text-[#94A3B8]"
                  >
                    {t('chat.inbox.noUnread')}
                  </Text>
                ) : (
                  EmptyChatState
                )
              }
              refreshing={inbox.pullToRefresh.refreshing}
              onRefresh={inbox.pullToRefresh.onRefresh}
              onEndReached={loadMore}
              isLoadingMore={inbox.isLoadingMore}
            />
          )}
        </ContentContainer>
      </KeyboardAvoidingView>
      <ArchiveChoiceSheet {...sheet} />
      <UndoToast {...toast} testID="archive-toast" />
    </SafeAreaView>
  );
}
