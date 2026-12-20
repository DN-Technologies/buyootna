/**
 * The two chat lists of a persona, «محادثاتي» and «المؤرشفة»: loading each
 * 20 at a time, and moving a chat between them at once while the server is
 * told. `conversations` never holds an archived chat, so every unread number
 * summed from it leaves them out.
 */
import { chatService, ConversationSummary } from '@/shared/api/chat.service';

import { insertByDate, withNewestPage, withOlderPage } from './messageLists';
import type { ChatState } from './types';

const CHATS_PER_PAGE = 20;

type Set = (update: (state: ChatState) => Partial<ChatState>) => void;
type Get = () => ChatState;

interface ListState {
  chats: ConversationSummary[];
  page: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
}

const read = (state: ChatState, archived: boolean): ListState =>
  archived
    ? {
        chats: state.archivedConversations,
        page: state.archivedPage,
        hasMore: state.hasMoreArchived,
        isLoading: state.isLoadingArchived,
        isLoadingMore: state.isLoadingMoreArchived,
      }
    : {
        chats: state.conversations,
        page: state.conversationsPage,
        hasMore: state.hasMoreConversations,
        isLoading: state.isLoadingConversations,
        isLoadingMore: state.isLoadingMoreConversations,
      };

const write = (list: ListState, archived: boolean): Partial<ChatState> =>
  archived
    ? {
        archivedConversations: list.chats,
        archivedPage: list.page,
        hasMoreArchived: list.hasMore,
        isLoadingArchived: list.isLoading,
        isLoadingMoreArchived: list.isLoadingMore,
      }
    : {
        conversations: list.chats,
        conversationsPage: list.page,
        hasMoreConversations: list.hasMore,
        isLoadingConversations: list.isLoading,
        isLoadingMoreConversations: list.isLoadingMore,
      };

/** The chat's row, in whichever list holds it. */
export const findChat = (
  state: Pick<ChatState, 'conversations' | 'archivedConversations'>,
  id: string,
) =>
  state.conversations.find((c) => c.id === id) ??
  state.archivedConversations.find((c) => c.id === id);

/** The same change to both lists. */
export const inBothLists = (
  state: ChatState,
  change: (chats: ConversationSummary[]) => ConversationSummary[],
) => ({
  conversations: change(state.conversations),
  archivedConversations: change(state.archivedConversations),
});

export function createChatLists(set: Set, get: Get) {
  // What the person last chose for a chat, while the server is being told:
  // it wins over what a list loaded meanwhile says
  const latest = new Map<string, { archived: boolean }>();
  // Requests about one chat go one after the other (archive, then «تراجع»)
  const queue = new Map<string, Promise<unknown>>();
  // Counts moves and persona changes, to tell answers from before them
  let moves = 0;
  let persona = 0;

  const patch = (archived: boolean, change: Partial<ListState>) =>
    set((state) => write({ ...read(state, archived), ...change }, archived));

  const createList = (archived: boolean) => {
    // The latest load; answers to earlier ones are dropped
    let request = 0;
    // Chats moved out since the last page: the ones after them moved up that
    // many places, so the next load steps back over them
    let movedOut = 0;

    // Only what belongs here. An API with the archive off ignores
    // `archived` and answers with every chat, none marked
    const accept = (rows: ConversationSummary[]) =>
      rows.filter((row) => {
        const chosen = latest.get(row.id);
        if (chosen) return chosen.archived === archived;
        return archived ? row.isArchived === true : true;
      });
    const marks = (state: ChatState, rows: ConversationSummary[]) => {
      const known = { ...state.archivedByConversation };
      rows.forEach((row) => {
        if (!latest.has(row.id) && row.isArchived !== undefined) {
          known[row.id] = row.isArchived;
        }
      });
      return known;
    };
    const fetchPage = (page: number) =>
      chatService.getConversations(page, CHATS_PER_PAGE, undefined, archived);

    return {
      load: async (reset = false) => {
        const mine = ++request;
        patch(archived, { isLoading: true });
        try {
          const res = await fetchPage(1);
          // A later load, or a cleared store (another persona), owns the list
          if (mine !== request) return;
          set((state) => {
            const list = read(state, archived);
            const rows = accept(res.data);
            const keepOlder = !reset && res.meta.hasNextPage && list.page > 1;
            if (!keepOlder) movedOut = 0;
            return {
              ...write(
                {
                  chats: keepOlder ? withNewestPage(list.chats, rows) : rows,
                  page: keepOlder ? list.page : 1,
                  hasMore: keepOlder ? list.hasMore : res.meta.hasNextPage,
                  isLoading: false,
                  isLoadingMore: false,
                },
                archived,
              ),
              archivedByConversation: marks(state, res.data),
              // Mid-move the server's numbers are from before it; the load
              // after the move brings them
              ...(!archived &&
                latest.size === 0 && {
                  archivedSummary: res.meta.archived ?? null,
                }),
            };
          });
        } catch (error) {
          console.error('Failed to load conversations:', error);
          if (mine === request) {
            patch(archived, { isLoading: false, isLoadingMore: false });
          }
        }
      },

      loadMore: async () => {
        const list = read(get(), archived);
        if (!list.hasMore || list.isLoading || list.isLoadingMore) return;
        const mine = request;
        const page = list.page + 1;
        const stepBack = Math.ceil(movedOut / CHATS_PER_PAGE);
        const first = Math.max(1, page - stepBack);
        const covered = movedOut;
        patch(archived, { isLoadingMore: true });
        try {
          const pages = await Promise.all(
            Array.from({ length: page - first + 1 }, (_, i) =>
              fetchPage(first + i),
            ),
          );
          // The list was reloaded meanwhile: that load cleared the flag, and
          // the next scroll asks again
          if (mine !== request) return;
          movedOut -= covered;
          const rows = pages.flatMap((res) => res.data);
          set((state) => {
            const current = read(state, archived);
            return {
              ...write(
                {
                  ...current,
                  chats: withOlderPage(current.chats, accept(rows)),
                  page,
                  hasMore: pages[pages.length - 1].meta.hasNextPage,
                  isLoadingMore: false,
                },
                archived,
              ),
              archivedByConversation: marks(state, rows),
            };
          });
        } catch (error) {
          console.error('Failed to load older conversations:', error);
          if (mine === request) patch(archived, { isLoadingMore: false });
        }
      },

      movedOut: () => {
        movedOut++;
      },
      clear: () => {
        request++;
        movedOut = 0;
      },
    };
  };

  const main = createList(false);
  const archive = createList(true);

  /** Puts a chat in the list it now belongs to; its row, if there is one. */
  const move = (id: string, archived: boolean, known?: ConversationSummary) => {
    moves++;
    const from = read(get(), !archived).chats.find((c) => c.id === id);
    const row = from ?? findChat(get(), id) ?? known;
    if (from) (archived ? main : archive).movedOut();
    set((state) => {
      const source = read(state, !archived);
      const target = read(state, archived);
      const summary = state.archivedSummary;
      const by = archived ? 1 : -1;
      return {
        ...write(
          { ...source, chats: source.chats.filter((c) => c.id !== id) },
          !archived,
        ),
        ...write(
          {
            ...target,
            chats:
              row && !target.chats.some((c) => c.id === id)
                ? insertByDate(
                    target.chats,
                    { ...row, isArchived: archived },
                    target.hasMore,
                  )
                : target.chats,
          },
          archived,
        ),
        archivedByConversation: {
          ...state.archivedByConversation,
          [id]: archived,
        },
        archivedSummary:
          summary && from
            ? {
                total: Math.max(0, summary.total + by),
                unreadChats: Math.max(
                  0,
                  summary.unreadChats + (from.unreadCount > 0 ? by : 0),
                ),
              }
            : summary,
      };
    });
    return row;
  };

  const reload = () => {
    void main.load();
    // Not opened yet: it loads when it is
    if (get().archivedPage > 0) void archive.load();
  };

  return {
    /** For an answer asked for now: is what it says about archiving stale? */
    movesSoFar: () => moves,

    actions: {
      loadConversations: main.load,
      loadMoreConversations: main.loadMore,
      loadArchived: archive.load,
      loadMoreArchived: archive.loadMore,

      setArchived: async (id: string, archived: boolean, onlyThisAd = false) => {
        const owner = persona;
        const choice = { archived };
        latest.set(id, choice);
        const row = move(id, archived);
        const request = (queue.get(id) ?? Promise.resolve()).then(async () => {
          if (!archived) return chatService.unarchive(id);
          await chatService.archive(id, onlyThisAd);
          return onlyThisAd;
        });
        // The next request about this chat waits for this one, whatever
        // becomes of it
        queue.set(
          id,
          request.catch(() => undefined),
        );
        let failure: { error: unknown } | null = null;
        let wasOnlyThisAd = false;
        try {
          wasOnlyThisAd = await request;
        } catch (error) {
          failure = { error };
        }
        // Changed again meanwhile («تراجع»), or another persona's lists now
        if (owner !== persona || latest.get(id) !== choice) {
          return wasOnlyThisAd;
        }
        latest.delete(id);
        queue.delete(id);
        if (failure) move(id, !archived, row);
        reload();
        if (failure) throw failure.error;
        return wasOnlyThisAd;
      },

      applyArchived: (id: string, archived: boolean) => {
        if (latest.has(id) || get().archivedByConversation[id] === archived) {
          return;
        }
        move(id, archived);
        reload();
      },
    },

    clear: () => {
      persona++;
      moves++;
      latest.clear();
      queue.clear();
      main.clear();
      archive.clear();
    },
  };
}
