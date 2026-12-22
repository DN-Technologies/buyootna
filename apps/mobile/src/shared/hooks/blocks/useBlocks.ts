import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { create } from 'zustand';

import { blocksService, type BlockTarget } from '@/shared/api/blocks.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useChatStore } from '@/shared/store/useChatStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

// Blocks belong to the account (all its profiles), so they're keyed by it
const blocksKey = (userId: string | null) => ['blocks', userId] as const;

const useAccountId = () => useAuthStore((s) => s.user?.id ?? null);

// Every query showing other accounts' ads or requests: a block (or unblock)
// takes their ads out of (or back into) all of them (Guideline 1.2)
const LISTING_QUERY_KEYS = [
  'homeProperties',
  'saleProperties',
  'rentProperties',
  'exchangeProperties',
  'userProperties',
  'property',
  'favorites',
  'searchResults',
  'mapDiscover',
  'serviceCompanies',
  // The companies tab (QA: a blocked company stayed in it)
  'companies',
  'offices',
  'companyRequests',
] as const;

/**
 * Bumped after each block and unblock, for screens that keep what they
 * loaded in state rather than in a query (the home feed) to reload it.
 */
export const useBlocksVersion = create<{ version: number }>(() => ({
  version: 0,
}));

/** The accounts this account blocked. */
export function useBlockedAccounts() {
  const accountId = useAccountId();
  return useQuery({
    queryKey: blocksKey(accountId),
    queryFn: blocksService.list,
    enabled: !!accountId,
  });
}

/** Whether this account blocked that one (null while unknown). */
export function useBlockStatus(userId: string | null | undefined) {
  const accountId = useAccountId();
  const query = useQuery({
    queryKey: [...blocksKey(accountId), 'status', userId],
    queryFn: () => blocksService.status(userId ?? ''),
    enabled: !!accountId && !!userId && userId !== accountId,
  });
  return query.data ? query.data.blocked : null;
}

/**
 * Blocking and unblocking with their confirmations. After either, the
 * blocked list, the chat list, stories and every list of ads or requests
 * are refreshed so the change shows at once.
 */
// What blocking does, said before it's confirmed
export const BLOCK_CONSEQUENCES =
  t('sharedUi.block.consequences');

export function useBlockFlow() {
  const accountId = useAccountId();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: blocksKey(accountId) });
    void queryClient.invalidateQueries({ queryKey: ['stories'] });
    void queryClient.invalidateQueries({ queryKey: ['reels'] });
    for (const key of LISTING_QUERY_KEYS) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
    useBlocksVersion.setState((s) => ({ version: s.version + 1 }));
    // From the start: the blocked account's chats leave the older pages too
    void useChatStore.getState().loadConversations(true);
  }, [accountId, queryClient]);

  // Blocks now, without asking: for screens that confirm in their own way
  // (the story viewer, where the app's alert would open behind it). Returns
  // the error message, or null when blocked.
  const block = useCallback(
    async (target: BlockTarget): Promise<string | null> => {
      try {
        await blocksService.block(target);
        refresh();
        return null;
      } catch (error) {
        return getApiErrorMessage(error, t('sharedUi.block.failed'));
      }
    },
    [refresh],
  );

  const askToBlock = useCallback(
    (
      target: BlockTarget,
      name: string,
      onBlocked?: () => void,
      onCancel?: () => void,
    ) => {
      showAlert(
        t('stories.block.title', { name }),
        BLOCK_CONSEQUENCES,
        [
          { text: t('common.cancel'), style: 'cancel', onPress: onCancel },
          {
            text: t('stories.block.confirm'),
            style: 'destructive',
            onPress: () => {
              void (async () => {
                try {
                  await blocksService.block(target);
                  refresh();
                  onBlocked?.();
                } catch (error) {
                  showAlert(t('common.error'), getApiErrorMessage(error, t('sharedUi.block.failed')));
                }
              })();
            },
          },
        ],
      );
    },
    [refresh],
  );

  const askToUnblock = useCallback(
    (userId: string, name: string, onUnblocked?: () => void) => {
      showAlert(
        t('sharedUi.block.unblockTitle', { name }),
        t('sharedUi.block.unblockBody'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('more.blocked.unblock'),
            onPress: () => {
              void (async () => {
                try {
                  await blocksService.unblock(userId);
                  refresh();
                  onUnblocked?.();
                } catch (error) {
                  showAlert(t('common.error'), getApiErrorMessage(error, t('sharedUi.block.unblockFailed')));
                }
              })();
            },
          },
        ],
      );
    },
    [refresh],
  );

  return { askToBlock, askToUnblock, block };
}
