import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useAdImageLimit } from '@/shared/hooks/properties/useAdImageLimit';
import { useListingStore } from '@/shared/store/useListingStore';

import AdLevelSection from '../AdLevelSection';

// The user has packages of both levels: «عادي / مميز» would be asked
jest.mock('@/shared/hooks/properties/useAdLevelChoice', () => ({
  useAdLevelChoice: () => ({
    shown: true,
    normalCount: 2,
    featuredCount: 1,
    normalAvailable: true,
    featuredAvailable: true,
    required: true,
  }),
}));
jest.mock('@/shared/api/plans.service', () => ({
  plansService: { getPublishOptions: jest.fn().mockResolvedValue({ options: [] }) },
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

// QA: the package is chosen at «اضافة اعلان»; it decides عادي/مميز and photos
describe('the form with a package chosen at the start', () => {
  afterEach(() => useListingStore.getState().resetForm());

  it('asks «عادي / مميز» only when no package was chosen', async () => {
    await render(<AdLevelSection />, { wrapper });
    expect(screen.getByTestId('ad-level-premium')).toBeTruthy();

    useListingStore.setState({ planSlotId: 'gold', adLevel: 'premium', adLevelChosen: true });
    await render(<AdLevelSection />, { wrapper });
    expect(screen.queryByTestId('ad-level-premium')).toBeNull();
    expect(screen.queryByTestId('ad-level-normal')).toBeNull();
  });

  it("takes the chosen package's photo limit", async () => {
    useListingStore.setState({ planSlotId: 'basic', planMaxImages: 7 });
    const { result } = await renderHook(() => useAdImageLimit('normal'), { wrapper });
    expect(result.current).toBe(7);
  });
});
