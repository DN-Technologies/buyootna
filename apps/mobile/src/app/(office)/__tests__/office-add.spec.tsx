import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { plansService } from '@/shared/api/plans.service';
import { useListingStore } from '@/shared/store/useListingStore';

import OfficeAddScreen from '../(listing)/office-add-listing';

jest.mock('expo-router', () => ({
  // Focus effects run as plain effects here
  useFocusEffect: (effect: () => void) =>
    jest.requireActual('react').useEffect(effect, [effect]),
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: () => jest.requireMock('expo-router').router,
}));

jest.mock('@/shared/api/plans.service', () => ({
  plansService: {
    getPublishOptions: jest.fn(),
  },
}));

// The phone field starts on the office's contact number (no made-up default)
jest.mock('@/shared/api/contactPhone.service', () => ({
  contactPhoneService: {
    get: jest.fn().mockResolvedValue({
      useAccountPhone: true,
      accountPhone: '+96599990000',
      contactPhone: null,
      contactPhoneVerified: false,
      effectivePhone: '+96599990000',
    }),
  },
}));

// The shared sections have their own specs: here they're placeholders
jest.mock('@/app/(individual)/add-listing/SharedPropertyInfo', () => {
  const { View } = jest.requireActual('react-native');
  return { __esModule: true, default: () => <View testID="shared-property-info" /> };
});
jest.mock('@/shared/components/add-listing/ImageUploadZone', () => {
  const { View } = jest.requireActual('react-native');
  return { __esModule: true, default: () => <View testID="image-upload-zone" /> };
});
jest.mock('@/shared/api/properties.service', () => ({
  propertiesService: { getFeaturesMetadata: jest.fn().mockResolvedValue(null) },
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file://test-image.jpg' }],
  }),
  MediaTypeOptions: { Images: 'Images' },
}));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 })),
  SafeAreaView: ({ children }: any) => children,
}));

// The cards follow the real publish options, the package step's (QA: «لديك
// 0» when the office's packages had other names)
const option = (slotId: string, adsRemaining: number, featuredDays: number) => ({
  type: 'PLAN_SLOT',
  slotId,
  title: slotId,
  subtitle: '',
  planName: slotId,
  color: '#15304D',
  adsRemaining,
  durationDays: 30,
  maxImagesPerAd: featuredDays ? 15 : 5,
  featuredDays,
  prioritySearch: false,
});
function mockWallet(overrides?: Partial<{ normal: number; featured: number }>) {
  const { normal = 5, featured = 4 } = overrides ?? {};
  (plansService.getPublishOptions as jest.Mock).mockResolvedValue({
    canPublish: normal + featured > 0,
    options: [
      option('office-basic', normal, 0),
      option('office-gold', featured, 7),
    ],
  });
}

async function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return await render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

// A complete sale ad in the shared store (the fields SharedPropertyInfo fills)
const fillProperty = () =>
  useListingStore.setState({
    governorate: { id: 'hawally', label: 'حولي' },
    area: { id: 'salmiya', label: 'السالمية' },
    propertyCategory: { id: 'land', label: 'أرض' },
    areaSize: '300',
    adDetails: 'تفاصيل',
  });

// Owner: «make sure the add ad in office looks exactly like the Figma»
// (4494:141944, 4494:141833, 4494:142107)
describe('Office «إضافة إعلان»', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert');
    useListingStore.getState().resetForm();
    mockWallet();
  });

  it('the top bar: back and «إضافة إعلان», no other button', async () => {
    const { getByText, getByTestId, queryByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(getByText('إضافة إعلان')).toBeTruthy();
    expect(queryByTestId('top-map-button')).toBeNull();
    await act(async () => {
      fireEvent.press(getByTestId('top-back-button'));
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('is laid out like a person\'s ad: نوع الإعلان, معلومات العقار, السعر والتفاصيل, الصور', async () => {
    const { getByText, getByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(getByTestId('office-add-form').props.style).not.toMatchObject({ direction: 'ltr' });
    expect(getByText('نوع الإعلان')).toBeTruthy();
    expect(getByTestId('shared-property-info')).toBeTruthy();
    expect(getByText('السعر والتفاصيل')).toBeTruthy();
    expect(getByTestId('image-upload-zone')).toBeTruthy();

    await act(async () => {
      fireEvent.press(getByTestId('listing-type-rent'));
    });
    expect(useListingStore.getState().listingType).toBe('rent');
  });

  it('a sale states its price (no switch), with an optional income switch', async () => {
    const { getByText, getByTestId, queryByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(getByText(/^السعر\s*\*?$/)).toBeTruthy();
    expect(getByTestId('input-price')).toBeTruthy();
    expect(queryByTestId('toggle-price')).toBeNull();
    expect(useListingStore.getState().showPrice).toBe(true);
    expect(getByText(/^مدخول العقار/)).toBeTruthy();
    expect(getByTestId('toggle-income')).toBeTruthy();
  });

  it('rent asks the monthly rent and its notes', async () => {
    useListingStore.setState({ listingType: 'rent' });
    const { getByText, getByTestId, queryByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(getByText(/^الايجار الشهري/)).toBeTruthy();
    expect(getByTestId('input-additional-expenses')).toBeTruthy();
    expect(queryByTestId('toggle-income')).toBeNull();
  });

  it('an exchange keeps the price switch (no price rule there)', async () => {
    useListingStore.setState({ listingType: 'exchange' });
    const { getByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(getByTestId('toggle-price')).toBeTruthy();
    expect(getByTestId('input-allocation')).toBeTruthy();
  });

  it("the phone is always on the ad, starting on the office's number", async () => {
    await renderWithClient(<OfficeAddScreen />);
    await waitFor(() => expect(useListingStore.getState().phoneNumber).toBe('99990000'));
    expect(useListingStore.getState().showPhone).toBe(true);
  });

  it('the cards count the real packages; «مميز» picks a featured package', async () => {
    const { findByText, findByTestId, getByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(await findByText('إعلان عادي')).toBeTruthy();
    expect(await findByText('إعلان مميز')).toBeTruthy();
    await findByTestId('ad-level-premium');
    // The screen picks its default package once the wallet loads; on a slow
    // CI runner that can land after the tap and undo it (QA 2026-12-09), so
    // tap until «مميز» sticks
    await waitFor(() => {
      fireEvent.press(getByTestId('ad-level-premium'));
      expect(useListingStore.getState().adLevel).toBe('premium');
    });
    const form = useListingStore.getState();
    expect(form.adLevel).toBe('premium');
    expect(form.planSlotId).toBe('office-gold');
    expect(form.planMaxImages).toBe(15);

    await act(async () => {
      fireEvent.press(getByTestId('ad-level-normal'));
    });
    expect(useListingStore.getState().planSlotId).toBe('office-basic');
  });

  it('with only مميز left, starts on «إعلان مميز» (عادي greyed out)', async () => {
    mockWallet({ normal: 0, featured: 3 });
    const { findByTestId } = await renderWithClient(<OfficeAddScreen />);
    await waitFor(() => expect(useListingStore.getState().adLevel).toBe('premium'));
    expect(useListingStore.getState().planSlotId).toBe('office-gold');
    expect((await findByTestId('ad-level-normal')).props.accessibilityState.disabled).toBe(true);
  });

  it('with no ads left, says so and «معاينة الاعلان» stays off', async () => {
    mockWallet({ normal: 0, featured: 0 });
    fillProperty();
    useListingStore.setState({ price: '150000' });
    const { findByText, getByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(await findByText(/لا توجد إعلانات متبقية/)).toBeTruthy();
    expect(getByTestId('button-preview-ad').props.accessibilityState?.disabled).toBe(true);
  });

  it('«معاينة الاعلان» opens the full preview once the ad is complete', async () => {
    const { getByTestId } = await renderWithClient(<OfficeAddScreen />);
    expect(getByTestId('button-preview-ad').props.accessibilityState?.disabled).toBe(true);

    await act(async () => {
      fillProperty();
      useListingStore.setState({ price: '150000' });
    });
    await waitFor(() =>
      expect(getByTestId('button-preview-ad').props.accessibilityState?.disabled).toBe(false),
    );
    await act(async () => {
      fireEvent.press(getByTestId('button-preview-ad'));
    });
    expect(router.push).toHaveBeenCalledWith('/(office)/(listing)/office-ad-preview');
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  // QA (High): after editing an ad, «إضافة إعلان» opened on its data
  it('starts clean after an ad was being edited', async () => {
    useListingStore.setState({
      isEdit: true,
      adDetails: 'بيت بموقع مميز',
      images: ['https://cdn/a.jpg'],
    });
    await renderWithClient(<OfficeAddScreen />);
    const form = useListingStore.getState();
    expect(form.isEdit).toBe(false);
    expect(form.adDetails).toBe('');
    expect(form.images).toEqual([]);
  });
});
