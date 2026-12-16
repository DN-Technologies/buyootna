// QA: عقاراتي's and a governorate's «اضافة اعلان» opened the form with no
// ads left. They now go through the same package check as the «+» sheet.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { plansService } from '@/shared/api/plans.service';
import { presentSheet } from '@/shared/utils/presentSheet';

import { useOfficeStartNewAd } from '../useOfficeStartNewAd';

jest.mock('@gorhom/bottom-sheet');
jest.mock('@/shared/api/plans.service', () => ({
  plansService: { getPublishOptions: jest.fn() },
}));
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const option = (slotId: string) => ({ slotId, maxImagesPerAd: 10, featuredDays: 0 });

function run() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useOfficeStartNewAd(), { wrapper });
}

describe('an office starting a new ad', () => {
  beforeEach(() => jest.clearAllMocks());

  it('no ads left: the packages sheet, never the form', async () => {
    (plansService.getPublishOptions as jest.Mock).mockResolvedValue({
      canPublish: false,
      options: [],
    });
    const { result } = await run();
    await act(async () => result.current.start());
    await act(async () => {});

    expect(presentSheet).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('one package: straight to the form', async () => {
    (plansService.getPublishOptions as jest.Mock).mockResolvedValue({
      canPublish: true,
      options: [option('s1')],
    });
    const { result } = await run();
    await act(async () => result.current.start());
    await act(async () => {});

    expect(router.push).toHaveBeenCalledWith('/(office)/(listing)/office-add-listing');
    expect(presentSheet).not.toHaveBeenCalled();
  });

  it('several: «اختر الباقة» first', async () => {
    (plansService.getPublishOptions as jest.Mock).mockResolvedValue({
      canPublish: true,
      options: [option('s1'), option('s2')],
    });
    const { result } = await run();
    await act(async () => result.current.start());
    await act(async () => {});

    expect(presentSheet).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });
});
