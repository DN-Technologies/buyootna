import {
  ArchivedSummary,
  ChatMessage,
  ChatMessageType,
  ChatReceipt,
  ConversationSummary,
  LocalAttachment,
  ProposalInput,
  StoryReplyTarget,
} from '@/shared/api/chat.service';

export interface ConversationPagination {
  hasNextPage: boolean;
  nextCursor: string | undefined;
}

/** What a text / ad / location / offer / appointment message is sent with. */
export interface SendMessagePayload {
  content?: string;
  type?: ChatMessageType;
  imageUrl?: string;
  propertyId?: string;
  // The shared ad's card until the server's copy arrives
  property?: ChatMessage['property'];
  // LOCATION
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  // APPOINTMENT / OFFER
  proposal?: ProposalInput;
  // Replying to this message (shown quoted on the new bubble)
  replyTo?: ChatMessage;
  // Replying to this story (shown quoted on the new bubble)
  storyReply?: StoryReplyTarget;
}

export interface ChatState {
  // «محادثاتي»: never an archived chat, so the unread numbers summed from it
  // (tab bar, «المزيد», app icon) leave those out
  conversations: ConversationSummary[];
  // «المؤرشفة», loaded when it is opened
  archivedConversations: ConversationSummary[];
  archivedPage: number;
  hasMoreArchived: boolean;
  isLoadingArchived: boolean;
  isLoadingMoreArchived: boolean;
  // The «المؤرشفة» row's numbers; null while the server has the archive off,
  // which hides the feature
  archivedSummary: ArchivedSummary | null;
  // Whether each known chat is archived; undefined: unknown, or archive off
  archivedByConversation: Record<string, boolean | undefined>;
  // Chat message state is keyed by conversationId everywhere below — there
  // is deliberately no single "active conversation's messages" field. A
  // shared/singleton field for the "current" room's messages was the root
  // cause of a critical bug where a message sent in one company's chat
  // could render inside a different company's chat room: React Navigation
  // keeps blurred stack screens mounted (not unmounted) rather than
  // destroying them, so two ChatDetailScreen instances (e.g. a chat opened,
  // then a different chat reached via a property/profile screen pushed on
  // top of it) can legitimately be mounted at the same time, both reading
  // from this store — if they shared one "active" slice, whichever screen
  // last became active would silently overwrite what the other was
  // showing. Keying every field by conversationId makes that class of bug
  // structurally impossible: each screen only ever reads its own
  // conversation's slice, however many chat screens happen to be mounted.
  messagesByConversation: Record<string, ChatMessage[]>;
  // How far the other person has received / read each conversation
  receiptByConversation: Record<string, ChatReceipt>;
  /** A receipt from the server (ignored when it's my own persona's). */
  applyReceipt: (receipt: {
    conversationId: string;
    identityId?: string;
    lastDeliveredAt?: string | null;
    lastReadAt?: string | null;
  }) => void;
  paginationByConversation: Record<string, ConversationPagination>;
  loadingConversationIds: Record<string, boolean>;
  // Last load of a conversation's messages failed (shown with a retry)
  loadErrorConversationIds: Record<string, boolean>;
  // Which conversation is currently focused on screen. Only used for
  // notification bookkeeping (skip incrementing unread count, mark as
  // read) — it never gates which messages a screen is allowed to render.
  activeConversationId: string | null;
  isLoadingConversations: boolean;
  // The list loads 20 chats at a time; older ones as it is scrolled
  conversationsPage: number;
  hasMoreConversations: boolean;
  isLoadingMoreConversations: boolean;

  // Actions
  /**
   * The newest chats. The older pages already loaded stay below them, so
   * coming back to the list keeps its place; `reset` starts over.
   */
  loadConversations: (reset?: boolean) => Promise<void>;
  /** The next 20 older chats, if there are any. */
  loadMoreConversations: () => Promise<void>;
  /** The same two for «المؤرشفة». */
  loadArchived: (reset?: boolean) => Promise<void>;
  loadMoreArchived: () => Promise<void>;
  /**
   * «أرشفة» / «إلغاء الأرشفة»: moved at once; moved back, and rejects, if
   * the server refuses. `onlyThisAd`: until a message about another one;
   * unarchiving resolves to whether it had been that.
   */
  setArchived: (
    conversationId: string,
    archived: boolean,
    onlyThisAd?: boolean,
  ) => Promise<boolean>;
  /** The same, done on another device, or by the server (`onlyThisAd`). */
  applyArchived: (conversationId: string, archived: boolean) => void;
  loadMessages: (
    conversationId: string,
    cursor?: string,
    shouldRefresh?: boolean,
  ) => Promise<void>;
  sendMessage: (conversationId: string, payload: SendMessagePayload) => boolean;
  /** Patches one message (an answered offer / appointment). */
  updateMessage: (
    conversationId: string,
    messageId: string,
    patch: Partial<ChatMessage>,
  ) => void;
  /** "حذف لدي": removes it here at once; restored if the server refuses. */
  hideMessage: (conversationId: string, messageId: string) => Promise<void>;
  /**
   * Photos / documents: shown at once from the device, uploaded (with
   * progress), then sent. A failed upload stays as a bubble to retry.
   */
  sendAttachments: (
    conversationId: string,
    payload: {
      files: LocalAttachment[];
      caption?: string;
      replyTo?: ChatMessage;
      storyReply?: StoryReplyTarget;
    },
  ) => Promise<void>;
  /** Tries a failed attachment message again. */
  retryAttachments: (conversationId: string, tempId: string) => Promise<void>;
  /**
   * Rolls back the optimistic bubble for a send the server refused to
   * persist (tempId comes back on the socket's message_error event).
   */
  messageFailed: (conversationId: string, tempId?: string) => void;
  receiveMessage: (conversationId: string, message: ChatMessage) => void;
  markConversationAsRead: (conversationId: string) => Promise<void>;
  setActiveConversation: (conversationId: string | null) => void;
  clear: () => void;
}

/** The store's starting (and cleared) data. */
export const EMPTY_CHAT_STATE = {
  conversations: [],
  archivedConversations: [],
  archivedPage: 0,
  hasMoreArchived: false,
  isLoadingArchived: false,
  isLoadingMoreArchived: false,
  archivedSummary: null,
  archivedByConversation: {},
  messagesByConversation: {},
  receiptByConversation: {},
  paginationByConversation: {},
  loadingConversationIds: {},
  loadErrorConversationIds: {},
  activeConversationId: null,
  isLoadingConversations: false,
  conversationsPage: 0,
  hasMoreConversations: false,
  isLoadingMoreConversations: false,
} satisfies Partial<ChatState>;
