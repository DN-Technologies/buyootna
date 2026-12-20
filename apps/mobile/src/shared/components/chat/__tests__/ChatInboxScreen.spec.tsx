import { fireEvent, render } from '@testing-library/react-native';

import { useChatLiveStore } from '@/shared/store/useChatLiveStore';

import ChatInboxScreen from '../ChatInboxScreen';

const mockPush = jest.fn();
let mockToken: string | null = 'token';
const mockLoadConversations = jest.fn();
const mockLoadMore = jest.fn();
let mockPersona = 'INDIVIDUAL';
const mockSetArchived = jest.fn();
const mockAlert = jest.fn();
let mockChat: Record<string, unknown> = {};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));

jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

jest.mock('expo-image', () => {
  const { View } = require('react-native');
  return { Image: (props: object) => <View {...props} /> };
});

jest.mock('@shopify/flash-list', () => {
  const { View } = require('react-native');
  return {
    FlashList: ({ data, renderItem, ListHeaderComponent, ListEmptyComponent, ListFooterComponent, onEndReached }: any) =>
      data?.length ? (
        <View testID="inbox-list" onEndReached={onEndReached}>
          {ListHeaderComponent}
          {data.map((item: { id: string }) => (
            <View key={item.id}>{renderItem({ item })}</View>
          ))}
          {ListFooterComponent}
        </View>
      ) : (
        // As FlashList: the header shows above the empty state too
        <View testID="inbox-list-empty">
          {ListHeaderComponent}
          {typeof ListEmptyComponent === 'function' ? (
            <ListEmptyComponent />
          ) : (
            (ListEmptyComponent ?? null)
          )}
        </View>
      ),
  };
});

jest.mock('@/shared/components/auth/GuestEmptyState', () => 'GuestEmptyState');
jest.mock('@/shared/components/chat/EmptyChatState', () => () => null);
jest.mock('@/shared/components/skeletons/ChatSkeleton', () => 'ChatSkeleton');

// The row's slide is native: its action is shown as if slid open
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { View } = require('react-native');
  return function Swipeable({
    children,
    renderLeftActions,
    renderRightActions,
  }: any) {
    return (
      <View>
        {children}
        {(renderLeftActions ?? renderRightActions)()}
      </View>
    );
  };
});
jest.mock('@/shared/utils/alert', () => ({
  showAlert: (...args: unknown[]) => mockAlert(...args),
}));
jest.mock('@/shared/hooks/notifications/useAppBadge', () => ({
  scheduleAppBadgeSync: jest.fn(),
}));

jest.mock('@/shared/hooks/chat/useConversationSearch', () => ({
  useConversationSearch: () => ({ results: [], isSearching: false }),
}));
jest.mock('@/shared/hooks/device/usePullToRefresh', () => ({
  usePullToRefresh: () => ({ refreshing: false, onRefresh: jest.fn() }),
}));
jest.mock('@/shared/hooks/device/useReloadOnResume', () => ({
  useReloadOnResume: jest.fn(),
}));

jest.mock('@/shared/services/socket.service', () => ({
  socketService: {
    onConversationUpdated: jest.fn(() => jest.fn()),
    onConversationReceipt: jest.fn(() => jest.fn()),
    onNewMessage: jest.fn(() => jest.fn()),
    onTyping: jest.fn(() => jest.fn()),
    onPresenceChanged: jest.fn(() => jest.fn()),
    onConversationArchived: jest.fn(() => jest.fn()),
  },
}));

jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: Object.assign(
    (selector: (state: unknown) => unknown) => selector({ token: mockToken }),
    { getState: () => ({ activeIdentity: { type: mockPersona } }) },
  ),
}));

const conversation = (over: object) => ({
  createdAt: '2026-10-11T10:00:00Z',
  updatedAt: '2026-10-11T10:00:00Z',
  propertyContext: null,
  requestContext: null,
  lastMessage: {
    id: 'm',
    content: 'مرحبا',
    type: 'TEXT',
    createdAt: '2026-10-11T10:00:00Z',
    isMine: false,
  },
  unreadCount: 0,
  ...over,
});

const mockConversations = [
  conversation({
    id: 'c-request',
    otherUser: { id: 'p1', name: 'محمد العتيبي', avatarUrl: 'https://x/1.jpg' },
    requestContext: { id: 'req-1', title: 'طلب تشطيب شقة' },
    unreadCount: 3,
  }),
  conversation({
    id: 'c-property',
    otherUser: { id: 'p2', name: 'سالم', avatarUrl: 'https://x/2.jpg' },
    propertyContext: { id: 'prop-1', category: 'APARTMENT', location: 'السالمية' },
  }),
];

jest.mock('@/shared/store/useChatStore', () => ({
  useChatStore: Object.assign(
    (selector: (state: unknown) => unknown) =>
      selector({
        conversations: mockConversations,
        archivedConversations: [],
        archivedSummary: null,
        loadConversations: mockLoadConversations,
        loadMoreConversations: mockLoadMore,
        receiveMessage: jest.fn(),
        isLoadingConversations: false,
        isLoadingMoreConversations: false,
        hasMoreConversations: false,
        conversationsPage: 1,
        ...mockChat,
      }),
    {
      getState: () => ({
        applyReceipt: jest.fn(),
        conversations: mockConversations,
        archivedConversations: [],
        setArchived: mockSetArchived,
      }),
    },
  ),
}));

describe('ChatInboxScreen (Figma 9191:26630)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockToken = 'token';
    mockChat = {};
    mockPersona = 'INDIVIDUAL';
    mockSetArchived.mockResolvedValue(false);
    useChatLiveStore.getState().reset();
  });

  it('lists the chats with what each is about', async () => {
    const { getByText, getByTestId } = await render(<ChatInboxScreen />);

    expect(getByText('محادثاتي')).toBeTruthy();
    expect(getByText('محمد العتيبي')).toBeTruthy();
    expect(getByText('طلب عرض سعر')).toBeTruthy();
    expect(getByText(/السالمية$/)).toBeTruthy();
    expect(getByTestId('chat-inbox-back')).toBeTruthy();

    await fireEvent.press(getByTestId('chat-list-item-c-request'));
    expect(mockPush).toHaveBeenCalledWith('/chat/c-request');
  });

  it('غير المقروء keeps only chats with unread messages', async () => {
    const { getByTestId, queryByText, getByText } = await render(
      <ChatInboxScreen />,
    );

    await fireEvent.press(getByTestId('chat-inbox-tab-UNREAD'));
    expect(getByText('محمد العتيبي')).toBeTruthy();
    expect(queryByText('سالم')).toBeNull();

    await fireEvent.press(getByTestId('chat-inbox-tab-ALL'));
    expect(getByText('سالم')).toBeTruthy();
  });

  // QA (Galaxy A36): 'غير المقروء' wrapped onto two lines and was cut
  it.each([
    ['ALL', 'الكل'],
    ['UNREAD', 'غير المقروء'],
  ])('keeps the %s tab label on one full-height line', async (id, label) => {
    const { getByTestId } = await render(<ChatInboxScreen />);

    const text = getByTestId(`chat-inbox-tab-label-${id}`);
    expect(text.props.children).toBe(label);
    expect(text.props.numberOfLines).toBe(1);
    expect(text.props.style?.letterSpacing).toBeUndefined();
    // Cairo 14: a 24 line keeps the Arabic marks inside it
    expect(String(text.props.className)).toContain('leading-[24px]');
  });

  it('shows who is online and who is typing', async () => {
    useChatLiveStore.getState().setOnline('p2', true);
    useChatLiveStore.getState().setTyping('c-request', true);
    const { getAllByTestId, getByTestId } = await render(<ChatInboxScreen />);

    expect(getAllByTestId('chat-online-dot')).toHaveLength(1);
    expect(getByTestId('chat-list-typing')).toBeTruthy();
    useChatLiveStore.getState().reset();
  });

  it.each(['chat-inbox-plus', 'chat-inbox-search-open'])(
    '%s turns the tabs into the search field, and ✕ brings them back',
    async (opener) => {
      const { getByTestId, queryByTestId } = await render(<ChatInboxScreen />);
      expect(queryByTestId('chat-inbox-search')).toBeNull();
      expect(getByTestId('chat-inbox-tab-ALL')).toBeTruthy();

      await fireEvent.press(getByTestId(opener));
      expect(queryByTestId('chat-inbox-tab-ALL')).toBeNull();
      await fireEvent.changeText(getByTestId('chat-inbox-search'), 'محمد');
      expect(getByTestId('chat-inbox-search').props.value).toBe('محمد');

      await fireEvent.press(getByTestId('chat-inbox-search-clear'));
      expect(queryByTestId('chat-inbox-search')).toBeNull();
      expect(getByTestId('chat-inbox-tab-ALL')).toBeTruthy();

      // Opening again starts empty
      await fireEvent.press(getByTestId('chat-inbox-plus'));
      expect(getByTestId('chat-inbox-search').props.value).toBe('');
    },
  );

  // Only the newest 20 chats could ever be seen
  it('loads older chats near the end of the list, with a spinner meanwhile', async () => {
    mockChat = { hasMoreConversations: true, isLoadingMoreConversations: true };
    const { getByTestId } = await render(<ChatInboxScreen />);
    expect(getByTestId('inbox-loading-more')).toBeTruthy();
    getByTestId('inbox-list').props.onEndReached();
    expect(mockLoadMore).toHaveBeenCalledTimes(1);
  });

  it('غير المقروء looks in the older chats when none loaded is unread', async () => {
    mockChat = {
      conversations: [mockConversations[1]],
      hasMoreConversations: true,
    };
    const { getByTestId } = await render(<ChatInboxScreen />);
    expect(mockLoadMore).not.toHaveBeenCalled();
    await fireEvent.press(getByTestId('chat-inbox-tab-UNREAD'));
    expect(mockLoadMore).toHaveBeenCalledTimes(1);
  });

  it('a message in a chat not loaded yet reloads the list', async () => {
    const { socketService } = require('@/shared/services/socket.service');
    await render(<ChatInboxScreen />);
    const onUpdated = (data: object) =>
      socketService.onConversationUpdated.mock.calls.forEach(
        ([listener]: [(d: object) => void]) => listener(data),
      );
    onUpdated({ conversationId: 'c-request', lastMessage: {} });
    expect(mockLoadConversations).not.toHaveBeenCalled();
    onUpdated({ conversationId: 'c-old', lastMessage: {} });
    expect(mockLoadConversations).toHaveBeenCalledTimes(1);
  });

  it('as a tab it has no back arrow', async () => {
    const { queryByTestId, getByText } = await render(
      <ChatInboxScreen variant="tab" />,
    );

    expect(getByText('محادثاتي')).toBeTruthy();
    expect(queryByTestId('chat-inbox-back')).toBeNull();
  });

  it('asks a guest to sign in instead of listing chats', async () => {
    mockToken = null;
    const { queryByText, queryByTestId } = await render(<ChatInboxScreen />);

    expect(queryByText('محمد العتيبي')).toBeNull();
    // Neither the search nor the tabs: only the sign-in prompt
    expect(queryByTestId('chat-inbox-search')).toBeNull();
    expect(queryByTestId('chat-inbox-tab-ALL')).toBeNull();
  });

  describe('archive', () => {
    const on = (total = 2, unreadChats = 1) => {
      mockChat = { archivedSummary: { total, unreadChats } };
    };

    it('shows nothing about it while the server has it off', async () => {
      const { queryByTestId } = await render(<ChatInboxScreen />);
      expect(queryByTestId('chat-archived-row')).toBeNull();
      expect(queryByTestId('chat-swipe-action-c-property')).toBeNull();
    });

    it('«المؤرشفة» opens the archive, with how many have unread', async () => {
      on();
      const { getByTestId, queryByTestId } = await render(<ChatInboxScreen />);
      expect(getByTestId('chat-archived-unread').props.children).toBe(1);
      await fireEvent.press(getByTestId('chat-archived-row'));
      expect(mockPush).toHaveBeenCalledWith('/chat/archived');

      await fireEvent.press(getByTestId('chat-inbox-tab-UNREAD'));
      expect(queryByTestId('chat-archived-row')).toBeNull();
    });

    it('hides the row with nothing archived', async () => {
      on(0, 0);
      const { queryByTestId, getByTestId } = await render(<ChatInboxScreen />);
      expect(queryByTestId('chat-archived-row')).toBeNull();
      expect(getByTestId('chat-swipe-action-c-property')).toBeTruthy();
    });

    it('an individual archives straight away, and can undo', async () => {
      on();
      const { getByTestId, getByText, queryByTestId } = await render(
        <ChatInboxScreen />,
      );
      await fireEvent.press(getByTestId('chat-swipe-action-c-property'));
      expect(mockSetArchived).toHaveBeenCalledWith('c-property', true, false);
      expect(queryByTestId('archive-choice-sheet')).toBeNull();
      expect(getByText('تمت أرشفة المحادثة')).toBeTruthy();

      await fireEvent.press(getByTestId('archive-toast-undo'));
      expect(mockSetArchived).toHaveBeenLastCalledWith(
        'c-property',
        false,
        false,
      );
      expect(queryByTestId('archive-toast')).toBeNull();
    });

    it.each([
      ['this-ad', true],
      ['whole', false],
    ])('an office chooses: %s', async (choice, onlyThisAd) => {
      on();
      mockPersona = 'OFFICE';
      const { getByTestId } = await render(<ChatInboxScreen />);
      await fireEvent(getByTestId('chat-list-item-c-request'), 'longPress');
      await fireEvent.press(getByTestId('chat-option-archive'));
      expect(mockSetArchived).not.toHaveBeenCalled();
      await fireEvent.press(getByTestId(`archive-choice-${choice}`));
      expect(mockSetArchived).toHaveBeenCalledWith(
        'c-request',
        true,
        onlyThisAd,
      );
    });

    it('a long-press opens the chat\'s options, as in WhatsApp', async () => {
      on();
      const { getByTestId, queryByTestId, getByText } = await render(
        <ChatInboxScreen />,
      );
      await fireEvent(getByTestId('chat-list-item-c-property'), 'longPress');
      expect(getByTestId('chat-options-sheet')).toBeTruthy();
      expect(getByTestId('chat-option-archive')).toBeTruthy();
      expect(getByText('فتح المحادثة')).toBeTruthy();
      // Nothing happens before an option is picked
      expect(mockSetArchived).not.toHaveBeenCalled();

      await fireEvent.press(getByTestId('chat-option-open'));
      expect(queryByTestId('chat-options-sheet')).toBeNull();
      expect(mockPush).toHaveBeenCalledWith('/chat/c-property');

      await fireEvent(getByTestId('chat-list-item-c-property'), 'longPress');
      await fireEvent.press(getByTestId('chat-option-archive'));
      expect(mockSetArchived).toHaveBeenCalledWith('c-property', true, false);
    });

    it('with every chat archived: the row, and no «لا توجد محادثات»', async () => {
      mockChat = { archivedSummary: { total: 3, unreadChats: 0 }, conversations: [] };
      const { getByTestId, queryByText } = await render(<ChatInboxScreen />);
      expect(getByTestId('chat-archived-row')).toBeTruthy();
      expect(getByTestId('chat-all-archived')).toBeTruthy();
      expect(queryByText('لا توجد محادثات حالياً')).toBeNull();
    });

    it('says so when the server refuses', async () => {
      on();
      mockSetArchived.mockRejectedValue(new Error('offline'));
      const { getByTestId, queryByTestId } = await render(<ChatInboxScreen />);
      await fireEvent.press(getByTestId('chat-swipe-action-c-property'));
      expect(mockAlert).toHaveBeenCalled();
      expect(queryByTestId('archive-toast')).toBeNull();
    });
  });
});
