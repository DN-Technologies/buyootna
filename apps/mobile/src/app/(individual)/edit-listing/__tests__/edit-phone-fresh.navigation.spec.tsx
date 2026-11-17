// With the real router: QA (High) — after an ad's phone was edited, its page
// and «اتصال» kept the old number. Nothing was refreshed after saving.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router, Stack, Tabs } from 'expo-router';
import { act, fireEvent, renderRouter } from 'expo-router/testing-library';
import { Text, TouchableOpacity } from 'react-native';

import { propertiesService } from '@/shared/api/properties.service';
import { useEditListing } from '@/shared/hooks/properties/useEditListing';
import { usePropertyDetails } from '@/shared/hooks/properties/usePropertyDetails';
import { useListingStore } from '@/shared/store/useListingStore';
import { adContactPhone } from '@/shared/utils/helpers/contact';

jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');
jest.mock('@/shared/api/properties.service', () => ({
  propertiesService: {
    getPropertyById: jest.fn(),
    getPropertyDetails: jest.fn(),
    updateProperty: jest.fn(),
    uploadImages: jest.fn(),
  },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const OLD = '99507399';
const NEW = '99560860';
const ad = (phoneNumber: string) => ({
  id: 'p1',
  type: 'SALE',
  category: 'APARTMENT',
  description: 'بيت بموقع مميز',
  price: 650000,
  images: ['https://cdn/a.jpg'],
  isFeatured: false,
  showPhone: true,
  phoneNumber,
});

let serverPhone = OLD;
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
});

// The ad page: the number «اتصال» dials
function AdPage() {
  const { property } = usePropertyDetails('p1');
  return <Text testID="call-number">{adContactPhone(property) ?? 'loading'}</Text>;
}

// The edit screen: change the phone, save
function EditScreen() {
  const { save } = useEditListing('p1');
  const phone = useListingStore((st) => st.phoneNumber);
  return (
    <>
      <Text testID="edit-phone">{phone || 'loading'}</Text>
      <TouchableOpacity
        onPress={() => useListingStore.getState().updateField('phoneNumber', NEW)}
      >
        <Text>رقم جديد</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => void save()}>
        <Text>حفظ</Text>
      </TouchableOpacity>
    </>
  );
}

const routes = {
  _layout: () => (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  ),
  '(individual)/_layout': () => (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="activity" />
    </Tabs>
  ),
  '(individual)/activity': () => <Text>activity-screen</Text>,
  '(individual)/edit-listing/[id]': EditScreen,
  'property/[id]': AdPage,
};

describe('edit an ad’s phone, then open the ad', () => {
  beforeEach(() => {
    (propertiesService.getPropertyById as jest.Mock).mockImplementation(async () =>
      ad(serverPhone),
    );
    (propertiesService.getPropertyDetails as jest.Mock).mockImplementation(
      async () => ad(serverPhone),
    );
    (propertiesService.updateProperty as jest.Mock).mockImplementation(
      async (_id: string, payload: { phoneNumber?: string }) => {
        if (payload.phoneNumber) serverPhone = payload.phoneNumber;
        return {};
      },
    );
  });

  it('«اتصال» dials the new number', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(individual)/activity' });

    // Seen once before the edit: the old number is cached
    await act(async () => router.push('/property/p1'));
    expect(await screen.findByText(OLD)).toBeTruthy();
    await act(async () => router.back());

    await act(async () => router.push('/(individual)/edit-listing/p1'));
    // The edit form has loaded the ad, then the phone is changed
    expect(await screen.findByText(OLD)).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('رقم جديد')));
    await act(async () => fireEvent.press(screen.getByText('حفظ')));
    expect(serverPhone).toBe(NEW);

    await act(async () => router.push('/property/p1'));
    expect(await screen.findByText(NEW)).toBeTruthy();
    expect(screen.queryByText(OLD)).toBeNull();
  });
});
