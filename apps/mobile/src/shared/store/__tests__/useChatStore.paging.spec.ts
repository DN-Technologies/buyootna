// The chats list loads 20 at a time: older pages as it is scrolled, kept when
// the newest page is loaded again on coming back to it
import { chatService } from '@/shared/api/chat.service';

import { useChatStore } from '../useChatStore';

jest.mock('@/shared/api/chat.service', () => ({
  chatService: { getConversations: jest.fn() },
}));
jest.mock('@/shared/services/socket.service', () => ({ socketService: {} }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: { getState: jest.fn(() => ({})) },
}));

const get = chatService.getConversations as jest.Mock;
// Chat n was last active n minutes before noon
const chat = (n: number) => ({
  id: `c${n}`,
  updatedAt: new Date(Date.UTC(2026, 11, 20, 12, -n)).toISOString(),
});
const page = (ns: number[], hasNextPage: boolean) => ({
  data: ns.map(chat),
  meta: { hasNextPage },
});
const store = () => useChatStore.getState();
const ids = () => store().conversations.map((c) => c.id);

describe('chats list pages', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    store().clear();
  });

  const loadTwo = async () => {
    get.mockResolvedValueOnce(page([1, 2], true));
    await store().loadConversations();
    get.mockResolvedValueOnce(page([3, 4], true));
    await store().loadMoreConversations();
  };

  it('adds the next page until there are no more', async () => {
    await loadTwo();
    expect(get).toHaveBeenLastCalledWith(2, 20, undefined, false);
    expect(ids()).toEqual(['c1', 'c2', 'c3', 'c4']);

    get.mockResolvedValueOnce(page([5], false));
    await store().loadMoreConversations();
    await store().loadMoreConversations();
    expect(get).toHaveBeenCalledTimes(3);
    expect(ids()).toEqual(['c1', 'c2', 'c3', 'c4', 'c5']);
  });

  it('keeps a chat that comes on two pages once', async () => {
    get.mockResolvedValueOnce(page([1, 2], true));
    await store().loadConversations();
    get.mockResolvedValueOnce(page([2, 3], false));
    await store().loadMoreConversations();
    expect(ids()).toEqual(['c1', 'c2', 'c3']);
  });

  it('coming back keeps the older pages under the newest one', async () => {
    await loadTwo();
    // c4 got a message; c1 left the list (blocked)
    get.mockResolvedValueOnce({
      data: [{ ...chat(0), id: 'c4' }, chat(2)],
      meta: { hasNextPage: true },
    });
    await store().loadConversations();
    expect(ids()).toEqual(['c4', 'c2', 'c3']);

    get.mockResolvedValueOnce(page([5], false));
    await store().loadMoreConversations();
    expect(get).toHaveBeenLastCalledWith(3, 20, undefined, false);
  });

  it('pull-to-refresh starts over', async () => {
    await loadTwo();
    get.mockResolvedValueOnce(page([1, 2], true));
    await store().loadConversations(true);
    expect(ids()).toEqual(['c1', 'c2']);
    get.mockResolvedValueOnce(page([3, 4], false));
    await store().loadMoreConversations();
    expect(get).toHaveBeenLastCalledWith(2, 20, undefined, false);
  });

  it('a list that now fits one page replaces everything', async () => {
    await loadTwo();
    get.mockResolvedValueOnce(page([2], false));
    await store().loadConversations();
    expect(ids()).toEqual(['c2']);
    expect(store().hasMoreConversations).toBe(false);
  });

  it('a failed page can be asked for again', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    get.mockResolvedValueOnce(page([1], true));
    await store().loadConversations();
    get.mockRejectedValueOnce(new Error('offline'));
    await store().loadMoreConversations();
    expect(store().isLoadingMoreConversations).toBe(false);
    get.mockResolvedValueOnce(page([2], false));
    await store().loadMoreConversations();
    expect(ids()).toEqual(['c1', 'c2']);
    error.mockRestore();
  });

  it("another profile's late answer never fills the cleared list", async () => {
    let answer: (value: unknown) => void = () => {};
    get.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const loading = store().loadConversations();
    store().clear();
    answer(page([1, 2], true));
    await loading;
    expect(ids()).toEqual([]);
  });
});
