import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChatListSkeleton from '@/shared/components/skeletons/ChatSkeleton';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import UndoToast from '@/shared/components/ui/UndoToast';
import { useArchiveChat } from '@/shared/hooks/chat/useArchiveChat';
import { t } from '@/shared/i18n';

import InboxChatList from './inbox/InboxChatList';
import InboxHeader from './inbox/InboxHeader';
import { useInboxConversations } from './inbox/useInboxConversations';

/** «المؤرشفة»: the archived chats, the same for every account type. */
export default function ArchivedChatsScreen() {
  const router = useRouter();
  const inbox = useInboxConversations('archived');
  const { unarchive, toast } = useArchiveChat();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ContentContainer className="flex-1">
        <InboxHeader title={t('officeApp.ads.archived')} onBack={() => router.back()} />
        {inbox.isLoading && inbox.conversations.length === 0 ? (
          <ChatListSkeleton count={6} />
        ) : (
          <InboxChatList
            chats={inbox.conversations}
            onlineByIdentity={inbox.onlineByIdentity}
            typingByConversation={inbox.typingByConversation}
            onOpen={(id) => router.push(`/chat/${id}`)}
            bottomPadding={40}
            action={{
              label: t('chat.archive.undo'),
              run: (chat) => unarchive(chat.id),
            }}
            empty={
              <Text
                testID="archived-empty"
                className="py-16 text-center font-cairo text-[14px] text-[#94A3B8]"
              >
                {t('chat.archive.none')}
              </Text>
            }
            refreshing={inbox.pullToRefresh.refreshing}
            onRefresh={inbox.pullToRefresh.onRefresh}
            onEndReached={inbox.loadMore}
            isLoadingMore={inbox.isLoadingMore}
          />
        )}
      </ContentContainer>
      <UndoToast {...toast} testID="archive-toast" />
    </SafeAreaView>
  );
}
