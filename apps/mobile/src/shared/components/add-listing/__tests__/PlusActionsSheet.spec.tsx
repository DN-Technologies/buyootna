import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { createRef } from 'react';

import { plansService, type PublishOption } from '@/shared/api/plans.service';
import { useListingStore } from '@/shared/store/useListingStore';
import { presentSheet } from '@/shared/utils/presentSheet';

import PlusActionsSheet from '../PlusActionsSheet';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/shared/api/plans.service', () => ({
  plansService: { getPublishOptions: jest.fn() },
}));

jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (selector: (state: { token: string }) => unknown) =>
    selector({ token: 'token' }),
}));
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));

// «اختر الباقة»: each package a button
jest.mock('@/shared/components/add-listing/PlanSlotPickerSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  return forwardRef(function MockPicker(
    props: { options: { slotId: string; title: string }[]; onSelectSlot: (id: string) => void },
    _ref: unknown,
  ) {
    return props.options.map((o) => (
      <RN.TouchableOpacity key={o.slotId} onPress={() => props.onSelectSlot(o.slotId)}>
        <RN.Text>{o.title}</RN.Text>
      </RN.TouchableOpacity>
    ));
  });
});

const option = (slotId: string, over: Partial<PublishOption> = {}): PublishOption => ({
  type: 'PLAN_SLOT',
  slotId,
  title: `باقة ${slotId}`,
  subtitle: '',
  planName: slotId,
  color: '#15304D',
  adsRemaining: 1,
  durationDays: 30,
  maxImagesPerAd: 5,
  featuredDays: 0,
  prioritySearch: false,
  ...over,
});

const getPublishOptions = plansService.getPublishOptions as jest.Mock;

const renderSheet = async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const onQuotaExhausted = jest.fn();
  const utils = await render(
    <QueryClientProvider client={client}>
      <PlusActionsSheet
        ref={createRef<BottomSheetModal>()}
        onQuotaExhausted={onQuotaExhausted}
      />
    </QueryClientProvider>,
  );
  return { ...utils, onQuotaExhausted };
};

// QA: the package was asked only at «نشر», after the whole form
describe('PlusActionsSheet › اضافة اعلان: the package first, then the form', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useListingStore.getState().resetForm();
  });

  it('with several kinds of package, asks which, then opens the form on it', async () => {
    getPublishOptions.mockResolvedValue({
      canPublish: true,
      options: [option('FREE_QUOTA', { type: 'FREE_QUOTA' }), option('gold', { featuredDays: 7, maxImagesPerAd: 15 })],
    });
    const { getByText } = await renderSheet();

    await act(async () => fireEvent.press(getByText('اضافة اعلان')));
    expect(presentSheet).toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    await act(async () => fireEvent.press(getByText('باقة gold')));
    expect(mockPush).toHaveBeenCalledWith('/add-listing');
    const form = useListingStore.getState();
    expect(form.planSlotId).toBe('gold');
    expect(form.adLevel).toBe('premium');
    expect(form.adLevelChosen).toBe(true);
    expect(form.planMaxImages).toBe(15);
  });

  it('with one package, opens the form on it without asking', async () => {
    getPublishOptions.mockResolvedValue({ canPublish: true, options: [option('basic')] });
    const { getByText } = await renderSheet();

    await act(async () => fireEvent.press(getByText('اضافة اعلان')));

    expect(presentSheet).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/add-listing');
    expect(useListingStore.getState().planSlotId).toBe('basic');
    expect(useListingStore.getState().adLevel).toBe('normal');
  });

  it('with no package, shows the packages sheet instead of the form', async () => {
    getPublishOptions.mockResolvedValue({ canPublish: false, options: [] });
    const { getByText, onQuotaExhausted } = await renderSheet();

    await act(async () => fireEvent.press(getByText('اضافة اعلان')));

    await waitFor(() => expect(onQuotaExhausted).toHaveBeenCalled());
    expect(mockPush).not.toHaveBeenCalled();
  });
});
