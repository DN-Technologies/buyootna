import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { useAddProject } from '../useAddProject';

jest.mock('@/shared/store/useAuthStore', () => {
  const state = { refreshProfile: jest.fn() };
  const useAuthStore = (selector?: (s: typeof state) => unknown) =>
    selector ? selector(state) : state;
  return { useAuthStore };
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

// QA: «عرض المشروع» opened the public profile, not the company's معرض الأعمال
describe('useAddProject › «عرض المشروع»', () => {
  it("opens the company's معرض الأعمال in place of the form", async () => {
    const { result } = await renderHook(() => useAddProject(), { wrapper });
    await act(async () => {
      result.current.viewProject();
    });
    expect(router.replace).toHaveBeenCalledWith('/company-projects');
    expect(router.push).not.toHaveBeenCalled();
  });
});
