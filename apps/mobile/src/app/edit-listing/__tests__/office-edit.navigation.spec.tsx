// With the real router: QA (High) — an office edited an ad (hid its phone)
// and, once saved, the individual user's screens and tab bar showed over
// the office's. Saving replaced the screen with /activity, the individual's
// tab, for every persona; and the edit screen lived in the individual's
// tabs. It is at the root now, and saving goes back where it was opened.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router, Stack, Tabs } from 'expo-router';
import { act, fireEvent, renderRouter } from 'expo-router/testing-library';
import { useEffect, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';

import { propertiesService } from '@/shared/api/properties.service';
import { useEditListing } from '@/shared/hooks/properties/useEditListing';
import {
  LISTING_UPDATED_MESSAGE,
  onListingUpdated,
} from '@/shared/utils/listingUpdated';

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

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: Infinity } },
});

function EditScreen() {
  const { save } = useEditListing('p1');
  return (
    <TouchableOpacity onPress={() => void save()}>
      <Text>حفظ</Text>
    </TouchableOpacity>
  );
}

// The office's ads, as the app's: it opened the edit, and says when saved
function OfficeAds() {
  const [toast, setToast] = useState('');
  useEffect(() => onListingUpdated(() => setToast(LISTING_UPDATED_MESSAGE)), []);
  return (
    <>
      <Text>office-ads</Text>
      <Text testID="toast">{toast}</Text>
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
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="activity" />
    </Tabs>
  ),
  '(individual)/activity': () => <Text>individual-activity</Text>,
  '(office)/_layout': () => (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="office-properties" />
    </Tabs>
  ),
  '(office)/office-properties': OfficeAds,
  'edit-listing/[id]': EditScreen,
};

describe("an office edits its ad and saves", () => {
  beforeEach(() => {
    (propertiesService.getPropertyById as jest.Mock).mockResolvedValue({
      id: 'p1',
      type: 'SALE',
      category: 'APARTMENT',
      description: 'شقة',
      price: 650000,
      images: ['https://cdn/a.jpg'],
      isFeatured: false,
      showPhone: true,
    });
    (propertiesService.updateProperty as jest.Mock).mockResolvedValue({});
  });

  it("goes back to the office's ads with the toast, never to the individual's screens", async () => {
    const screen = await renderRouter(routes, {
      initialUrl: '/(office)/office-properties',
    });
    await act(async () => router.push('/edit-listing/p1'));
    expect(await screen.findByText('حفظ')).toBeTruthy();
    // The edit screen opens on its own, not inside the individual's tabs
    expect(screen.queryByText('individual-activity')).toBeNull();

    await act(async () => fireEvent.press(screen.getByText('حفظ')));

    expect(screen.getByText('office-ads')).toBeTruthy();
    expect(screen.getByTestId('toast')).toHaveTextContent(LISTING_UPDATED_MESSAGE);
    expect(screen.queryByText('individual-activity')).toBeNull();
  });
});
