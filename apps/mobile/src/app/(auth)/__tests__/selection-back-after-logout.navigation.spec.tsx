// With the real router: QA (iOS) — after تسجيل خروج, the back arrow on
// «اختيار نوع الحساب» did nothing until a restart. The guest-redirect
// layouts (add-listing, add-alert, request-quote) stay mounted in the tabs
// once visited; on logout they replaced whatever screen was open.
import { router, Stack, Tabs, useNavigationContainerRef } from 'expo-router';
import { act, fireEvent, renderRouter } from 'expo-router/testing-library';
import { useEffect } from 'react';
import { Text, TouchableOpacity } from 'react-native';

import AccountTypeSelectionScreen from '@/app/(auth)/selection';
import AddAlertLayout from '@/app/(individual)/add-alert/_layout';
import AddListingLayout from '@/app/(individual)/add-listing/_layout';
import RequestQuoteLayout from '@/app/(individual)/request-quote/_layout';
import { setRootNavigationRef } from '@/shared/navigation/rootNavigation';
import { useAuthStore } from '@/shared/store/useAuthStore';

// «اختيار نوع الحساب» reads the providers flag; these tests render it
// without a QueryClient, so the flag is off, as today
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: () => false,
  useFeatureFlags: () => ({ data: undefined }),
}));

jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');

const page = (label: string) =>
  function Page() {
    return <Text>{label}</Text>;
  };

function RootLayout() {
  const ref = useNavigationContainerRef();
  useEffect(() => {
    setRootNavigationRef(ref);
    return () => setRootNavigationRef(null);
  }, [ref]);
  return <Stack screenOptions={{ headerShown: false }} />;
}

const routes = {
  _layout: () => <RootLayout />,
  '(individual)/_layout': () => (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" options={{ title: 'tab-home' }} />
      <Tabs.Screen name="more" options={{ title: 'tab-more' }} />
    </Tabs>
  ),
  '(individual)/home': page('home-screen'),
  // As the guest's المزيد: «إنشاء حساب»
  '(individual)/more': () => (
    <TouchableOpacity onPress={() => router.push('/(auth)/selection')}>
      <Text>إنشاء حساب</Text>
    </TouchableOpacity>
  ),
  '(individual)/add-listing/_layout': AddListingLayout,
  '(individual)/add-listing/index': page('add-listing-screen'),
  '(individual)/add-alert/_layout': AddAlertLayout,
  '(individual)/add-alert/index': page('add-alert-screen'),
  '(individual)/request-quote/_layout': RequestQuoteLayout,
  '(individual)/request-quote/index': page('request-quote-screen'),
  '(auth)/_layout': () => <Stack screenOptions={{ headerShown: false }} />,
  '(auth)/selection': AccountTypeSelectionScreen,
};

describe('«اختيار نوع الحساب» back, after تسجيل خروج', () => {
  afterEach(() => useAuthStore.setState({ token: null, isLoading: false }));

  it('logging out leaves the screen open, and back works from the account screen', async () => {
    useAuthStore.setState({ token: 't', isLoading: false });
    const screen = await renderRouter(routes, { initialUrl: '/(individual)/home' });

    // Signed in, the user opened the three forms earlier, then went to المزيد
    for (const path of ['add-listing', 'add-alert', 'request-quote'] as const) {
      await act(async () => router.navigate(`/(individual)/${path}`));
      expect(screen.getByText(`${path}-screen`)).toBeTruthy();
    }
    await act(async () => router.navigate('/(individual)/more'));

    // تسجيل خروج (the individual المزيد only signs out)
    await act(async () => useAuthStore.setState({ token: null }));
    expect(screen.getByText('إنشاء حساب')).toBeTruthy();

    // «إنشاء حساب» › «اختيار نوع الحساب» › back
    await act(async () => fireEvent.press(screen.getByText('إنشاء حساب')));
    expect(screen.getByText('تخطي والمتابعة كزائر')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByTestId('selection-back-button')));
    expect(screen.queryByText('تخطي والمتابعة كزائر')).toBeNull();
    expect(screen.getByText('إنشاء حساب')).toBeTruthy();
  });

  it('a guest opening a form still goes to «اختيار نوع الحساب», and back returns', async () => {
    useAuthStore.setState({ token: null, isLoading: false });
    const screen = await renderRouter(routes, { initialUrl: '/(individual)/home' });

    await act(async () => router.navigate('/(individual)/add-listing'));
    expect(screen.getByText('تخطي والمتابعة كزائر')).toBeTruthy();

    await act(async () => fireEvent.press(screen.getByTestId('selection-back-button')));
    expect(screen.getByText('home-screen')).toBeTruthy();
  });

  it('with nothing under it, back opens the guest home', async () => {
    useAuthStore.setState({ token: null, isLoading: false });
    const screen = await renderRouter(routes, { initialUrl: '/(auth)/selection' });

    await act(async () => fireEvent.press(screen.getByTestId('selection-back-button')));
    expect(screen.getByText('home-screen')).toBeTruthy();
  });
});
