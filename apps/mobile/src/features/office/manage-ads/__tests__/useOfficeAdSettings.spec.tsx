import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { officeService } from '@/shared/api/office.service';
import { showAlert } from '@/shared/utils/alert';

import { useOfficeAdSettings } from '../useOfficeAdSettings';

jest.mock('@/shared/api/office.service', () => ({
  officeService: { getAdSettings: jest.fn(), updateAdSettings: jest.fn() },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ activeIdentity: { id: 'office-1' } }),
}));

const service = officeService as jest.Mocked<typeof officeService>;

describe('useOfficeAdSettings', () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    client.clear();
    jest.clearAllMocks();
    service.getAdSettings.mockResolvedValue({
      allowCall: true,
      notifyExpiry: true,
      notifyMessages: true,
    });
  });

  it('saves only the switch that changed', async () => {
    service.updateAdSettings.mockResolvedValue({} as never);
    const { result } = await renderHook(() => useOfficeAdSettings(), { wrapper });
    await waitFor(() => expect(result.current.settings).toBeTruthy());

    await act(() => result.current.change('allowCall', false));

    expect(service.updateAdSettings).toHaveBeenCalledWith({ allowCall: false });
    await waitFor(() => expect(result.current.settings?.allowCall).toBe(false));
  });

  it('puts the switch back and says so when saving fails', async () => {
    service.updateAdSettings.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useOfficeAdSettings(), { wrapper });
    await waitFor(() => expect(result.current.settings).toBeTruthy());

    await act(() => result.current.change('notifyMessages', false));

    await waitFor(() =>
      expect(result.current.settings?.notifyMessages).toBe(true),
    );
    expect(showAlert).toHaveBeenCalled();
  });
});
