import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  type AppNotification,
  notificationsService,
} from '@/shared/api/notifications.service';
import { t } from '@/shared/i18n';
import { openAsPersona } from '@/shared/navigation/openAsPersona';
import { useAlertStore } from '@/shared/store/useAlertStore';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';

import { scheduleAppBadgeSync } from './useAppBadge';

/** Same key as the notifications screen, so both share one list. */
const NOTIFICATIONS_QUERY_KEY = ['notifications'];

/** An unread notice the server asked to show as a popup (data.popup). */
export function nextPopup(list: AppNotification[]): AppNotification | undefined {
  return list.find((n) => !n.isRead && n.data?.popup === true);
}

/**
 * «مميزات استثنائية» and other admin grants flagged `popup` show once as a
 * popup, not only in «الإشعارات»: when the app opens, comes back to the
 * front, or their push arrives. Shown means read, so it never repeats.
 */
export function useAdminGrantPopup() {
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const shown = useRef(new Set<string>());
  const checking = useRef(false);

  const check = useCallback(async () => {
    if (!token || checking.current) return;
    // Another popup is open: try again on the next occasion
    if (useAlertStore.getState().visible) return;
    checking.current = true;
    try {
      const list = await queryClient.fetchQuery({
        queryKey: NOTIFICATIONS_QUERY_KEY,
        queryFn: () => notificationsService.list(),
        staleTime: 0,
      });
      const popup = nextPopup(list.filter((n) => !shown.current.has(n.id)));
      if (!popup) return;
      shown.current.add(popup.id);

      queryClient.setQueryData<AppNotification[]>(NOTIFICATIONS_QUERY_KEY, (prev) =>
        prev?.map((n) => (n.id === popup.id ? { ...n, isRead: true } : n)),
      );
      notificationsService
        .markAsRead(popup.id)
        .then(() => scheduleAppBadgeSync())
        .catch(() => undefined);

      const route = popup.data?.route;
      showAlert(popup.title, popup.body, [
        ...(route
          ? [
              {
                text: t('sharedUi.viewBalance'),
                onPress: () => void openAsPersona(route, popup.identityId),
              },
            ]
          : []),
        { text: t('common.close'), style: 'cancel' as const },
      ]);
    } catch {
      // Offline or signed out meanwhile: the next occasion tries again
    } finally {
      checking.current = false;
    }
  }, [token, queryClient]);

  useEffect(() => {
    if (!token) return;
    void check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    const received = Notifications.addNotificationReceivedListener((n) => {
      if ((n.request.content.data as { popup?: unknown } | undefined)?.popup) {
        void check();
      }
    });
    return () => {
      appState.remove();
      received.remove();
    };
  }, [token, check]);
}
