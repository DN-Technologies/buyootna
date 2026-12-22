import { FlashListRef } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { KeyboardAvoidingView, Pressable, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatMessage } from '@/shared/api/chat.service';
import ArchiveChoiceSheet from '@/shared/components/chat/ArchiveChoiceSheet';
import AttachmentPreviewSheet from '@/shared/components/chat/AttachmentPreviewSheet';
import ChatComposerSheets from '@/shared/components/chat/ChatComposerSheets';
import ChatHeader from '@/shared/components/chat/ChatHeader';
import ChatInputBar from '@/shared/components/chat/ChatInputBar';
import ChatMessageList from '@/shared/components/chat/ChatMessageList';
import ChatPinnedPropertyBar from '@/shared/components/chat/ChatPinnedPropertyBar';
import ChatSearchBar from '@/shared/components/chat/ChatSearchBar';
import ChatUnavailableNotice from '@/shared/components/chat/ChatUnavailableNotice';
import MessageOptionsSheet from '@/shared/components/chat/MessageOptionsSheet';
import { chatStarters } from '@/shared/components/chat/new-chat/chatStarters';
import NewChatIntro from '@/shared/components/chat/new-chat/NewChatIntro';
import ReplyComposeBar from '@/shared/components/chat/ReplyComposeBar';
import VideoPlayerModal from '@/shared/components/chat/VideoPlayerModal';
import ReportReasonSheet from '@/shared/components/report/ReportReasonSheet';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import UndoToast from '@/shared/components/ui/UndoToast';
import { useBlockFlow } from '@/shared/hooks/blocks/useBlocks';
import { useArchiveChat } from '@/shared/hooks/chat/useArchiveChat';
import { useChatComposer } from '@/shared/hooks/chat/useChatComposer';
import { useChatConversation } from '@/shared/hooks/chat/useChatConversation';
import {
  useChatLiveSignals,
  useIsOnline,
  useIsTyping,
} from '@/shared/hooks/chat/useChatLiveSignals';
import { useChatMedia } from '@/shared/hooks/chat/useChatMedia';
import { useChatNavigation } from '@/shared/hooks/chat/useChatNavigation';
import { useChatReport } from '@/shared/hooks/chat/useChatReport';
import { useChatSearch } from '@/shared/hooks/chat/useChatSearch';
import { useStartConversation } from '@/shared/hooks/chat/useStartConversation';
import { useTypingSignal } from '@/shared/hooks/chat/useTypingSignal';
import { hostProfileRoute } from '@/shared/hooks/properties/usePropertyActions';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { quoteOf } from '@/shared/store/useChatStore';
import { NEW_CHAT_ID } from '@/shared/utils/openChat';
import { openChatFile } from '@/shared/utils/openChatFile';

/**
 * One conversation. The screen only lays the parts out; what they do lives
 * in the chat hooks: useChatConversation (messages, text, reply, options),
 * useChatComposer (the "+" sheets, files, voice, offers), useChatMedia
 * (photos and videos), useChatSearch, useChatReport and useChatNavigation.
 */
export default function ChatDetailsScreen() {
  const params = useLocalSearchParams<{
    id: string;
    recipientId?: string;
    propertyId?: string;
    requestId?: string;
    // From a story's «إرسال رسالة»
    storyId?: string;
    storyMediaType?: string;
    storyThumbnail?: string;
    storyAuthorId?: string;
  }>();
  const routeId = Array.isArray(params.id) ? params.id[0] : params.id;
  const listRef = useRef<FlashListRef<any>>(null);
  const inputRef = useRef<TextInput>(null);

  // Opened as /chat/new: the screen shows right away and the conversation
  // is created here, instead of the tap waiting for it
  const isNewChat = routeId === NEW_CHAT_ID;
  const { conversationId: startedId, isStarting } = useStartConversation({
    recipientId: isNewChat ? params.recipientId : undefined,
    propertyId: isNewChat ? params.propertyId : undefined,
    requestId: isNewChat ? params.requestId : undefined,
  });
  const conversationId = isNewChat ? (startedId ?? '') : routeId;

  const chat = useChatConversation({
    conversationId,
    listRef,
    initialStoryTarget: params.storyId
      ? {
          storyId: params.storyId,
          preview: {
            mediaType: params.storyMediaType === 'VIDEO' ? 'VIDEO' : 'IMAGE',
            thumbnailUrl: params.storyThumbnail || null,
            isLive: true,
            authorIdentityId: params.storyAuthorId ?? null,
            unavailable: false,
          },
        }
      : null,
  });

  // Replying to a story: straight to the keyboard
  useEffect(() => {
    if (!params.storyId) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [params.storyId]);

  // "متصل" / "يكتب الان..." for the other person, and my own typing signal
  useChatLiveSignals();
  const isOtherOnline = useIsOnline(chat.otherUserId);
  const isOtherTyping = useIsTyping(conversationId);
  useTypingSignal(conversationId, chat.inputText);

  // 🔍 in the header: search this chat, jump between matches
  const search = useChatSearch({
    conversationId,
    messages: chat.displayMessages,
    hasOlderMessages: chat.hasOlderMessages,
    loadOlder: chat.handleLoadMore,
  });

  const composer = useChatComposer({
    conversationId,
    replyTarget: chat.replyTarget,
    setReplyTarget: chat.setReplyTarget,
    storyTarget: chat.storyTarget,
    setStoryTarget: chat.setStoryTarget,
    listRef,
  });
  const media = useChatMedia(chat.displayMessages);
  const navigation = useChatNavigation(chat.propertyContext?.id);
  const { reportSheetRef, handleReportUser, handleSubmitReport } =
    useChatReport(chat.otherUserId);
  const router = useRouter();
  const { askToBlock } = useBlockFlow();
  const archive = useArchiveChat();
  const { conversation } = chat;
  const toggleArchive =
    conversation && chat.isArchived !== undefined
      ? () =>
          chat.isArchived
            ? archive.unarchive(conversation.id)
            : archive.start(conversation)
      : undefined;
  // Blocked: the conversation leaves the list, so leave it too
  const handleBlockUser = () =>
    chat.otherUserId &&
    askToBlock(
      { identityId: chat.otherUserId },
      chat.otherUserName || t('chat.thisUser'),
      () => router.back(),
    );

  // Their profile, from their photo and name. Not for an account that's
  // gone, nor from a server that doesn't say which kind it is
  const otherType = conversation?.otherUser.type;
  const profileRoute =
    otherType && chat.otherUserId && !chat.otherUnavailable
      ? hostProfileRoute({ id: chat.otherUserId, role: otherType })
      : null;
  const openProfile = profileRoute
    ? () => router.push(profileRoute as never)
    : undefined;

  // No messages yet: first messages to pick, for what the chat is about
  // Read as the rest of the chat does; switching profile leaves the chat
  const myType = useAuthStore.getState().activeIdentity?.type;
  const starters = chat.otherUnavailable
    ? []
    : chatStarters({
        me: myType,
        about: chat.propertyContext
          ? 'property'
          : chat.requestContext
            ? 'request'
            : null,
      });
  const pickStarter = (text: string) => {
    chat.setInputText(text);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  // Replying (swipe right or رد): show what's quoted and open the keyboard
  const startReply = (message: ChatMessage) => {
    chat.setReplyTarget(message);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* Invisible Overlay to Close Dropdowns */}
      {chat.showMoreMenu && (
        <Pressable
          className="absolute inset-0 z-40 bg-transparent"
          onPress={() => {
            chat.setShowAttachmentMenu(false);
            chat.setShowMoreMenu(false);
          }}
        />
      )}

      <ContentContainer className="flex-1">
        <KeyboardAvoidingView style={{ flex: 1 }}>
          <ChatHeader
            userName={chat.otherUserName}
            isOnline={isOtherOnline && !chat.otherUnavailable}
            isTyping={isOtherTyping && !chat.otherUnavailable}
            avatarUrl={chat.otherUserAvatar}
            isLoading={chat.isHeaderLoading}
            onReportUser={handleReportUser}
            onBlockUser={chat.otherUserId ? handleBlockUser : undefined}
            isArchived={chat.isArchived}
            onToggleArchive={toggleArchive}
            showMoreMenu={chat.showMoreMenu}
            setShowMoreMenu={chat.setShowMoreMenu}
            onPressSearch={search.open}
            onPressProfile={openProfile}
          />

          {search.isOpen && (
            <ChatSearchBar
              query={search.query}
              onChangeQuery={search.setQuery}
              position={search.position}
              total={search.total}
              isSearching={search.isSearching}
              onOlder={search.older}
              onNewer={search.newer}
              onClose={search.close}
            />
          )}

          <ChatPinnedPropertyBar
            propertyContext={chat.propertyContext}
            requestContext={chat.requestContext}
            onPressRequest={navigation.openRequest}
            visible={chat.showPinnedContext}
            onDismiss={() => chat.setShowPinnedContext(false)}
            onPressProperty={navigation.openProperty}
          />

          <ChatMessageList
            listRef={listRef}
            messages={chat.displayMessages}
            onLoadMore={chat.handleLoadMore}
            onPressProperty={navigation.openMessageProperty}
            onPressImage={media.openImage}
            isLoading={isStarting || chat.isLoadingMessages}
            loadFailed={chat.loadFailed}
            onRetry={chat.handleRetryLoad}
            onReply={startReply}
            onLongPressMessage={chat.setOptionsFor}
            otherUserName={chat.otherUserName}
            onOpenPhotos={media.openPhotos}
            onOpenFile={openChatFile}
            onOpenVideo={media.openVideo}
            focusMessageId={search.focusId}
            otherReceipt={chat.otherReceipt}
            onRespondToProposal={composer.respondToProposal}
            onCounterProposal={composer.startCounter}
            onRetryAttachments={composer.retryAttachments}
            emptyState={
              // Not before the conversation (and who it's with) has loaded
              conversation && (
                <NewChatIntro
                  name={chat.otherUserName}
                  avatarUrl={chat.otherUserAvatar}
                  onOpenProfile={openProfile}
                  starters={starters}
                  onPickStarter={pickStarter}
                />
              )
            }
          />

          {chat.replyTarget && !chat.otherUnavailable && (
            <ReplyComposeBar
              reply={quoteOf(chat.replyTarget)}
              otherName={chat.otherUserName}
              onCancel={() => chat.setReplyTarget(null)}
            />
          )}
          {chat.storyTarget && !chat.otherUnavailable && (
            <ReplyComposeBar
              story={chat.storyTarget.preview}
              otherName={chat.otherUserName}
              onCancel={() => chat.setStoryTarget(null)}
            />
          )}
          {/* Their account is deleted, suspended or blocked: say so where
              the message field was (QA: the chat looked normal and messages
              went nowhere) */}
          {chat.otherUnavailable ? (
            <ChatUnavailableNotice />
          ) : (
            <ChatInputBar
              inputRef={inputRef}
              sendDisabled={!conversationId}
              inputText={chat.inputText}
              onInputChange={chat.setInputText}
              onSend={chat.handleSendMessage}
              showAttachmentMenu={chat.showAttachmentMenu}
              setShowAttachmentMenu={chat.setShowAttachmentMenu}
              onPickedFiles={composer.handlePickedFiles}
              onCompose={composer.setComposer}
              onSendVoice={composer.sendVoice}
            />
          )}
        </KeyboardAvoidingView>
      </ContentContainer>

      {media.viewer}

      {/* Long-press on a message: رد / نسخ / حذف لدي */}
      <MessageOptionsSheet
        message={chat.optionsFor}
        onClose={() => chat.setOptionsFor(null)}
        onReply={startReply}
        onCopy={chat.copyMessage}
        onHide={chat.hideMessage}
      />

      <ChatComposerSheets
        composer={composer.composer}
        counterOf={composer.counterOf}
        isRent={chat.propertyContext?.type === 'RENT'}
        onClose={composer.closeComposer}
        onSend={composer.sendRich}
      />

      <VideoPlayerModal url={media.videoUrl} onClose={media.closeVideo} />

      {/* Picked from the "+" panel: review before sending */}
      <AttachmentPreviewSheet
        files={composer.pickedFiles}
        onClose={composer.discardPickedFiles}
        onSend={composer.sendPickedFiles}
      />

      <ArchiveChoiceSheet {...archive.sheet} />
      <UndoToast {...archive.toast} testID="archive-toast" />

      <ReportReasonSheet ref={reportSheetRef} onSubmit={handleSubmitReport} />
    </SafeAreaView>
  );
}
