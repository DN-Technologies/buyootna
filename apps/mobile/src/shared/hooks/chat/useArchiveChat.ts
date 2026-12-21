import { useCallback, useRef, useState } from 'react';

import type { ConversationSummary } from '@/shared/api/chat.service';
import { scheduleAppBadgeSync } from '@/shared/hooks/notifications/useAppBadge';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { useChatStore } from '@/shared/store/useChatStore';
import { showAlert } from '@/shared/utils/alert';

interface Done {
  id: string;
  archived: boolean;
  onlyThisAd: boolean;
}

const MESSAGE = {
  archived: t('sharedUi.chat.archived'),
  onlyThisAd: t('sharedUi.chat.archivedAd'),
  unarchived: t('sharedUi.chat.unarchived'),
};

/**
 * «أرشفة» / «إلغاء الأرشفة» from a screen: done at once, with a toast to
 * take it back, and an error if the server refuses.
 *
 * One chat carries every ad a customer asks about. So a company or office
 * archiving a chat that is about an ad or a request is asked which it wants:
 * the whole chat, or this ad only (`askAbout` is the chat to ask about).
 */
export function useArchiveChat() {
  const [done, setDone] = useState<Done | null>(null);
  const [askAbout, setAskAbout] = useState<ConversationSummary | null>(null);

  // Whether the chat last unarchived had been for one ad only
  const wasOnlyThisAd = useRef<Promise<boolean>>(Promise.resolve(false));

  const run = useCallback(async (change: Done, showToast: boolean) => {
    setDone(showToast ? change : null);
    try {
      const request = useChatStore
        .getState()
        .setArchived(change.id, change.archived, change.onlyThisAd);
      if (!change.archived) wasOnlyThisAd.current = request.catch(() => false);
      await request;
      // The icon number leaves archived chats out
      scheduleAppBadgeSync();
    } catch {
      setDone((current) => (current === change ? null : current));
      showAlert(
        t('common.error'),
        change.archived
          ? t('sharedUi.chat.archiveFailed')
          : t('sharedUi.chat.unarchiveFailed'),
      );
    }
  }, []);

  const archive = useCallback(
    (id: string, onlyThisAd = false) => {
      setAskAbout(null);
      void run({ id, archived: true, onlyThisAd }, true);
    },
    [run],
  );
  const unarchive = useCallback(
    (id: string) => {
      setAskAbout(null);
      void run({ id, archived: false, onlyThisAd: false }, true);
    },
    [run],
  );

  /** «أرشفة» tapped: straight away, or the choice first (see above). */
  const start = useCallback(
    (chat: ConversationSummary) => {
      const type = useAuthStore.getState().activeIdentity?.type;
      const isBusiness = type === 'COMPANY' || type === 'OFFICE';
      if (isBusiness && (chat.propertyContext || chat.requestContext)) {
        setAskAbout(chat);
      } else {
        archive(chat.id);
      }
    },
    [archive],
  );

  return {
    start,
    unarchive,
    sheet: {
      chat: askAbout,
      onArchive: archive,
      onClose: useCallback(() => setAskAbout(null), []),
    },
    toast: {
      visible: !!done,
      message: !done
        ? ''
        : !done.archived
          ? MESSAGE.unarchived
          : done.onlyThisAd
            ? MESSAGE.onlyThisAd
            : MESSAGE.archived,
      onUndo: useCallback(async () => {
        if (!done) return;
        setDone(null);
        // «إلغاء الأرشفة» taken back: archived the way it was
        const onlyThisAd = !done.archived && (await wasOnlyThisAd.current);
        await run({ ...done, archived: !done.archived, onlyThisAd }, false);
      }, [done, run]),
      onDismiss: useCallback(() => setDone(null), []),
    },
  };
}
