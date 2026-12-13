import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { notificationsService } from '@/shared/api/notifications.service';
import { openAsPersona } from '@/shared/navigation/openAsPersona';
import { useAlertStore } from '@/shared/store/useAlertStore';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';

import { nextPopup, useAdminGrantPopup } from '../useAdminGrantPopup';

jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock('@/shared/api/notifications.service', () => ({
  notificationsService: { list: jest.fn(), markAsRead: jest.fn() },
}));
jest.mock('@/shared/navigation/openAsPersona', () => ({ openAsPersona: jest.fn() }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('../useAppBadge', () => ({ scheduleAppBadgeSync: jest.fn() }));

const api = notificationsService as unknown as Record<string, jest.Mock>;
const alert = showAlert as jest.Mock;

const grant = {
  id: 'n1',
  userId: 'u1',
  type: 'ADMIN_CUSTOM_MESSAGE' as const,
  title: 'مميزات استثنائية',
  body: 'قامت الإدارة بمنح حسابك مميزات استثنائية 1 إعلان.',
  identityId: 'identity-1',
  isRead: false,
  data: { route: '/account-balance', popup: true },
  createdAt: '2026-12-13T19:45:00Z',
};

function render() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useAdminGrantPopup(), { wrapper });
}

describe('useAdminGrantPopup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ token: 'token' } as never);
    useAlertStore.setState({ visible: false } as never);
    api.markAsRead.mockResolvedValue({});
  });

  it('picks only an unread notice flagged popup', () => {
    expect(nextPopup([{ ...grant, isRead: true }])).toBeUndefined();
    expect(nextPopup([{ ...grant, data: { route: '/x' } }])).toBeUndefined();
    expect(nextPopup([grant])).toBe(grant);
  });

  it('shows the grant once as a popup and marks it read', async () => {
    api.list.mockResolvedValue([grant]);
    render();

    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    const [title, body, buttons] = alert.mock.calls[0];
    expect(title).toBe('مميزات استثنائية');
    expect(body).toBe(grant.body);
    expect(buttons.map((b: { text: string }) => b.text)).toEqual(['عرض الرصيد', 'إغلاق']);
    expect(api.markAsRead).toHaveBeenCalledWith('n1');

    buttons[0].onPress();
    expect(openAsPersona).toHaveBeenCalledWith('/account-balance', 'identity-1');
  });

  it('shows nothing without a popup notice, or when signed out', async () => {
    api.list.mockResolvedValue([{ ...grant, data: { route: '/x' } }]);
    render();
    await waitFor(() => expect(api.list).toHaveBeenCalled());
    expect(alert).not.toHaveBeenCalled();

    api.list.mockClear();
    useAuthStore.setState({ token: null } as never);
    render();
    expect(api.list).not.toHaveBeenCalled();
  });
});
