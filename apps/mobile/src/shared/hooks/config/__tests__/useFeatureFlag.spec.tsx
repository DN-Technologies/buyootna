import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { featureFlagsService } from '@/shared/api/featureFlags.service';

import { useFeatureFlag } from '../useFeatureFlag';

jest.mock('@/shared/api/featureFlags.service', () => ({
  featureFlagsService: { get: jest.fn() },
}));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: { user: { id: string } }) => unknown) => select({ user: { id: 'u1' } }),
}));

const get = featureFlagsService.get as jest.Mock;

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe('useFeatureFlag', () => {
  beforeEach(() => get.mockReset());

  it('is off while loading, then follows the API', async () => {
    let resolve!: (v: Record<string, boolean>) => void;
    get.mockReturnValue(new Promise((r) => (resolve = r)));
    const { result } = await renderHook(() => useFeatureFlag('new-thing'), { wrapper });
    expect(result.current).toBe(false);
    resolve({ 'new-thing': true });
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('an unknown flag is off', async () => {
    get.mockResolvedValue({ other: true });
    const { result } = await renderHook(() => useFeatureFlag('new-thing'), { wrapper });
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });

  it('a failed load leaves every flag off', async () => {
    get.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useFeatureFlag('new-thing'), { wrapper });
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });
});
