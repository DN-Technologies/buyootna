// With the real router: QA (High) — after editing an ad, «إضافة إعلان»
// opened on that ad's data until a restart: a refresh of the ad refilled
// the shared form. The edit screen is at the root (not in the
// individual's tabs) and saving goes back to where it was opened.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router, Stack, Tabs } from 'expo-router';
import { act, fireEvent, renderRouter } from 'expo-router/testing-library';
import { Text, TouchableOpacity } from 'react-native';

import { propertiesService } from '@/shared/api/properties.service';
import { useEditListing } from '@/shared/hooks/properties/useEditListing';
import { useFreshListingForm } from '@/shared/hooks/properties/useFreshListingForm';
import { useListingStore } from '@/shared/store/useListingStore';

jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');
jest.mock('@/shared/api/properties.service', () => ({
  propertiesService: {
    getPropertyById: jest.fn(),
    updateProperty: jest.fn(),
    uploadImages: jest.fn(),
  },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const ad = (description: string) => ({
  id: 'p1',
  type: 'SALE',
  category: 'APARTMENT',
  description,
  price: 650000,
  images: ['https://cdn/a.jpg'],
  isFeatured: false,
});

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: Infinity } },
});

// The edit screen, as the app uses it: the hook, the form's text, save
function EditScreen() {
  const { save } = useEditListing('p1');
  const adDetails = useListingStore((s) => s.adDetails);
  return (
    <>
      <Text testID="edit-form">{adDetails || 'empty'}</Text>
      <TouchableOpacity onPress={() => void save()}>
        <Text>حفظ</Text>
      </TouchableOpacity>
    </>
  );
}

// «إضافة إعلان», as the app starts it: a fresh form, showing its text
function AddScreen() {
  useFreshListingForm();
  const adDetails = useListingStore((s) => s.adDetails);
  return <Text testID="add-form">{adDetails || 'empty'}</Text>;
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
  'edit-listing/[id]': EditScreen,
  '(individual)/add-listing/index': AddScreen,
};

describe('edit an ad, save, then start a new one', () => {
  beforeEach(() => {
    (propertiesService.getPropertyById as jest.Mock).mockResolvedValue(
      ad('بيت بموقع مميز'),
    );
    (propertiesService.updateProperty as jest.Mock).mockResolvedValue({});
  });

  it('leaves the shared form empty, even when the ad refreshes later', async () => {
    const screen = await renderRouter(routes, {
      initialUrl: '/(individual)/activity',
    });
    await act(async () => router.push('/edit-listing/p1'));
    expect(await screen.findByText('بيت بموقع مميز')).toBeTruthy();

    await act(async () => fireEvent.press(screen.getByText('حفظ')));
    expect(screen.getByText('activity-screen')).toBeTruthy();
    expect(useListingStore.getState().adDetails).toBe('');

    // The saved ad refreshes after the edit screen closed
    await act(async () => {
      queryClient.setQueryData(['editListingProperty', 'p1'], ad('بيت بموقع مميز'));
    });

    // «إضافة إعلان» would open on this form: still clean
    const form = useListingStore.getState();
    expect(form.isEdit).toBe(false);
    expect(form.adDetails).toBe('');
    expect(form.images).toEqual([]);
  });

  it('leaving the edit with back, the next new ad still starts empty', async () => {
    const screen = await renderRouter(routes, {
      initialUrl: '/(individual)/activity',
    });
    await act(async () => router.push('/edit-listing/p1'));
    expect(await screen.findByText('بيت بموقع مميز')).toBeTruthy();

    await act(async () => router.back());
    await act(async () => router.push('/(individual)/add-listing'));

    expect(screen.getByTestId('add-form').props.children).toBe('empty');
    expect(useListingStore.getState().isEdit).toBe(false);
  });
});
