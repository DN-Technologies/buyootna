import { FlashList } from '@shopify/flash-list';
import type { ReactElement } from 'react';
import { ActivityIndicator, View } from 'react-native';

import type { ConversationSummary } from '@/shared/api/chat.service';

import ChatListItem from '../ChatListItem';
import { rowProps } from './inboxRow';
import SwipeableChatRow from './SwipeableChatRow';

// 12 between the chat cards
const RowGap = () => <View className="h-3" />;

interface InboxChatListProps {
  chats: ConversationSummary[];
  onlineByIdentity: Record<string, boolean>;
  typingByConversation: Record<string, boolean>;
  onOpen: (conversationId: string) => void;
  empty: ReactElement | (() => ReactElement) | null;
  bottomPadding: number;
  // Search results: taps reach the rows while the keyboard is up
  persistTaps?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  // Older chats, as the list nears its end
  onEndReached?: () => void;
  isLoadingMore?: boolean;
  // «المؤرشفة», above the chats
  header?: ReactElement | null;
  // «أرشفة» or «إلغاء الأرشفة»: by swipe or long-press
  action?: { label: string; run: (chat: ConversationSummary) => void };
  // Search covers archived chats too: those are tagged
  tagArchived?: boolean;
}

/** The chat cards, 12 apart, as the list or the search results. */
export default function InboxChatList({
  chats,
  onlineByIdentity,
  typingByConversation,
  onOpen,
  empty,
  bottomPadding,
  persistTaps = false,
  refreshing,
  onRefresh,
  onEndReached,
  isLoadingMore = false,
  header = null,
  action,
  tagArchived = false,
}: InboxChatListProps) {
  return (
    <FlashList
      data={chats}
      // Rows read live maps the list data doesn't hold
      extraData={[onlineByIdentity, typingByConversation, action, tagArchived]}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps={persistTaps ? 'handled' : undefined}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: bottomPadding,
      }}
      ItemSeparatorComponent={RowGap}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      refreshing={refreshing}
      onRefresh={onRefresh}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        isLoadingMore ? (
          <ActivityIndicator
            testID="inbox-loading-more"
            color="#15304D"
            style={{ paddingVertical: 16 }}
          />
        ) : null
      }
      renderItem={({ item }) => {
        const row = (
          <ChatListItem
            {...rowProps(item, {
              isOnline: !!onlineByIdentity[item.otherUser?.id],
              isTyping: !!typingByConversation[item.id],
            })}
            isArchived={tagArchived && item.isArchived}
            onPress={() => onOpen(item.id)}
            action={
              action && { label: action.label, run: () => action.run(item) }
            }
          />
        );
        return action ? (
          <SwipeableChatRow
            id={item.id}
            label={action.label}
            onAction={() => action.run(item)}
          >
            {row}
          </SwipeableChatRow>
        ) : (
          row
        );
      }}
    />
  );
}
