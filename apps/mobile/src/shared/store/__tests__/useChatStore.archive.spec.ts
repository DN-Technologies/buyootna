// «المؤرشفة»: a chat moves between the two lists at once, and stays where the
// person put it whatever answers arrive late
import { chatService } from '@/shared/api/chat.service';

import { useChatStore } from '../useChatStore';

jest.mock('@/shared/api/chat.service', () => ({
  chatService: {
    getConversations: jest.fn(),
    getMessages: jest.fn(),
    markAsRead: jest.fn(),
    archive: jest.fn(),
    unarchive: jest.fn(),
  },
}));
jest.mock('@/shared/services/socket.service', () => ({ socketService: {} }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: { getState: () => ({}) },
}));

const api = chatService as unknown as Record<string, jest.Mock>;
const store = () => useChatStore.getState();
const mainIds = () => store().conversations.map((c) => c.id);
const archivedIds = () => store().archivedConversations.map((c) => c.id);

// The server: chat n was last active n minutes before noon
let server: { id: string; archived: boolean; unreadCount: number; n: number }[];
const answer = async (
  page: number,
  limit: number,
  _q?: string,
  archived?: boolean,
) => {
  const all = server.filter((c) => c.archived === archived);
  const inArchive = server.filter((c) => c.archived);
  return {
    data: all.slice((page - 1) * limit, page * limit).map((c) => ({
      id: c.id,
      unreadCount: c.unreadCount,
      updatedAt: new Date(Date.UTC(2026, 11, 20, 12, -c.n)).toISOString(),
      isArchived: c.archived,
      otherUser: { id: `u${c.n}` },
    })),
    meta: {
      hasNextPage: all.length > page * limit,
      ...(archived === false && {
        archived: {
          total: inArchive.length,
          unreadChats: inArchive.filter((c) => c.unreadCount > 0).length,
        },
      }),
    },
  };
};
const setOnServer = (archived: boolean) => async (id: string) => {
  server.find((c) => c.id === id)!.archived = archived;
  return false;
};
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const message = (over: object = {}) =>
  ({
    id: 'm1',
    type: 'TEXT',
    content: 'hi',
    isMine: false,
    createdAt: '2026-12-20T13:00:00.000Z',
    ...over,
  }) as never;

describe('archived chats', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    server = [1, 2, 3].map((n) => ({
      id: `c${n}`,
      archived: n === 3,
      unreadCount: n === 1 ? 2 : 0,
      n,
    }));
    api.getConversations.mockImplementation(answer);
    api.archive.mockImplementation(setOnServer(true));
    api.unarchive.mockImplementation(setOnServer(false));
    store().clear();
  });

  it('keeps the two lists apart, with the numbers for the row', async () => {
    await store().loadConversations();
    expect(mainIds()).toEqual(['c1', 'c2']);
    expect(store().archivedSummary).toEqual({ total: 1, unreadChats: 0 });
    await store().loadArchived();
    expect(archivedIds()).toEqual(['c3']);
  });

  it('a server with the archive off hides it, and lists everything', async () => {
    api.getConversations.mockResolvedValue({
      data: [{ id: 'c1', unreadCount: 0, updatedAt: '2026-12-20' }],
      meta: { hasNextPage: false },
    });
    await store().loadConversations();
    expect(store().archivedSummary).toBeNull();
    expect(mainIds()).toEqual(['c1']);
    await store().loadArchived();
    expect(archivedIds()).toEqual([]);
  });

  it('moves at once, and puts it back in its place by date', async () => {
    await store().loadConversations();
    await store().loadArchived();
    const archiving = store().setArchived('c1', true);
    expect(mainIds()).toEqual(['c2']);
    expect(archivedIds()).toEqual(['c1', 'c3']);
    expect(store().archivedSummary).toEqual({ total: 2, unreadChats: 1 });
    await archiving;

    void store().setArchived('c3', false);
    expect(mainIds()).toEqual(['c2', 'c3']);
  });

  it('moves back, and rejects, when the server refuses', async () => {
    await store().loadConversations();
    api.archive.mockRejectedValue(new Error('offline'));
    await expect(store().setArchived('c1', true)).rejects.toThrow('offline');
    expect(mainIds()).toEqual(['c1', 'c2']);
    expect(store().archivedSummary).toEqual({ total: 1, unreadChats: 0 });
  });

  it('a list asked for before, or during, does not bring it back', async () => {
    await store().loadConversations();
    const old = await answer(1, 20, undefined, false);
    const before = deferred<typeof old>();
    api.getConversations.mockReturnValueOnce(before.promise);
    void store().loadConversations();
    const sent = deferred<boolean>();
    api.archive.mockReturnValue(sent.promise);
    const archiving = store().setArchived('c1', true);

    before.resolve(old);
    await settle();
    expect(mainIds()).toEqual(['c2']);

    const during = deferred<typeof old>();
    api.getConversations.mockReturnValueOnce(during.promise);
    void store().loadConversations();
    server[0].archived = true;
    sent.resolve(false);
    await archiving;
    during.resolve(old);
    await settle();
    expect(mainIds()).toEqual(['c2']);
  });

  it('«تراجع» right away: sent after the first, and wins', async () => {
    await store().loadConversations();
    const sent = deferred<void>();
    api.archive.mockImplementation(async (id: string) => {
      await sent.promise;
      return setOnServer(true)(id);
    });
    const archiving = store().setArchived('c1', true);
    const undo = store().setArchived('c1', false);
    await settle();
    expect(api.unarchive).not.toHaveBeenCalled();
    sent.resolve();
    await Promise.all([archiving, undo]);
    await settle();
    expect(mainIds()).toEqual(['c1', 'c2']);
    expect(server[0].archived).toBe(false);
  });

  it('for this ad only: says so, and tells whether it was when undone', async () => {
    await store().loadConversations();
    await store().setArchived('c1', true, true);
    expect(api.archive).toHaveBeenCalledWith('c1', true);
    api.unarchive.mockResolvedValue(true);
    expect(await store().setArchived('c1', false)).toBe(true);
  });

  it('a message in an archived chat keeps it there, counted once', async () => {
    await store().loadConversations();
    server.push({ id: 'c0', archived: true, unreadCount: 0, n: 0 });
    server.sort((a, b) => a.n - b.n);
    await store().loadArchived();
    // Heard by the archive and by the list under it
    store().receiveMessage('c3', message());
    store().receiveMessage('c3', message());
    expect(archivedIds()).toEqual(['c3', 'c0']);
    expect(store().archivedConversations[0].unreadCount).toBe(1);
    expect(mainIds()).toEqual(['c1', 'c2']);
  });

  it('follows another device, and the server bringing a chat back', async () => {
    await store().loadConversations();
    await store().loadArchived();
    server[2].archived = false;
    store().applyArchived('c3', false);
    expect(mainIds()).toEqual(['c1', 'c2', 'c3']);
    await settle();
    expect(mainIds()).toEqual(['c1', 'c2', 'c3']);
    expect(archivedIds()).toEqual([]);

    // Its own echo changes nothing
    api.getConversations.mockClear();
    store().applyArchived('c3', false);
    expect(api.getConversations).not.toHaveBeenCalled();
  });

  it('an archived chat opened from a push stays out of the main list', async () => {
    await store().loadConversations();
    api.getMessages.mockResolvedValue({
      data: [],
      meta: {
        hasNextPage: false,
        isArchived: true,
        otherUser: { id: 'u3', name: 'x' },
      },
    });
    await store().loadMessages('c3');
    expect(mainIds()).toEqual(['c1', 'c2']);
    expect(archivedIds()).toEqual(['c3']);
    expect(store().archivedByConversation.c3).toBe(true);
  });

  it('archiving from a long list skips no older chat', async () => {
    server = Array.from({ length: 65 }, (_, i) => ({
      id: `c${i + 1}`,
      archived: false,
      unreadCount: 0,
      n: i + 1,
    }));
    await store().loadConversations();
    await store().loadMoreConversations();
    await store().setArchived('c5', true);
    await settle();
    await store().loadMoreConversations();
    await store().loadMoreConversations();
    const expected = server.filter((c) => !c.archived).map((c) => c.id);
    expect(mainIds()).toEqual(expected);
  });

  it("another profile's lists are left alone by an answer for this one", async () => {
    await store().loadConversations();
    const sent = deferred<void>();
    api.archive.mockReturnValue(sent.promise);
    const archiving = store().setArchived('c1', true);
    store().clear();
    api.getConversations.mockClear();
    sent.resolve();
    await archiving;
    expect(mainIds()).toEqual([]);
    expect(api.getConversations).not.toHaveBeenCalled();
  });
});
