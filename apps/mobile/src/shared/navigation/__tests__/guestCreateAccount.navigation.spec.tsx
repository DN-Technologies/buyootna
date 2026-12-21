// With the real router and the app's navigation guard: «إنشاء حساب» on a
// guest's المزيد, «تخطي والمتابعة كزائر», then «إنشاء حساب» again (QA:
// the second tap did nothing until a restart).
import {
  router,
  Stack,
  Tabs,
  useNavigationContainerRef,
} from 'expo-router';
import { act, fireEvent, renderRouter } from 'expo-router/testing-library';
import { useEffect } from 'react';
import { Text, TouchableOpacity } from 'react-native';

import AccountTypeSelectionScreen from '@/app/(auth)/selection';

import {
  installNavigationDebounce,
  onNavigationStateChange,
} from '../installNavigationDebounce';
import { getRootNavigationRef, setRootNavigationRef } from '../rootNavigation';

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

// As app/_layout: the root stack, its ref and the guard's state listener
function RootLayout() {
  const ref = useNavigationContainerRef();
  useEffect(() => {
    setRootNavigationRef(ref);
    const off = ref.addListener('state', () =>
      onNavigationStateChange(
        (ref.getCurrentRoute() as { key?: string } | undefined)?.key,
      ),
    );
    return () => {
      off();
      setRootNavigationRef(null);
    };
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
  '(individual)/home': page('guest-home-screen'),
  // As the guest's المزيد: «إنشاء حساب» opens the account type screen
  '(individual)/more': () => (
    <TouchableOpacity onPress={() => router.push('/(auth)/selection')}>
      <Text>إنشاء حساب</Text>
    </TouchableOpacity>
  ),
  '(auth)/_layout': () => <Stack screenOptions={{ headerShown: false }} />,
  // The real screen
  '(auth)/selection': AccountTypeSelectionScreen,
};

const tabGroups = () =>
  (
    getRootNavigationRef()?.getRootState() as unknown as {
      routes: { state?: { routes: { name: string }[] } }[];
    }
  ).routes[0].state!.routes.filter((route) => route.name === '(individual)')
    .length;

describe('a guest: «إنشاء حساب», continue as guest, «إنشاء حساب» again', () => {
  beforeAll(() => installNavigationDebounce());

  it('opens the account screen every time, and back on المزيد each time', async () => {
    const screen = await renderRouter(routes, {
      initialUrl: '/(individual)/more',
    });
    // A person's taps are seconds apart, past the guard's 600 ms
    // (renderRouter turns on fake timers, which own Date)
    let now = Date.now();
    const later = () => {
      now += 2_000;
      jest.setSystemTime(now);
    };

    for (let round = 1; round <= 3; round++) {
      later();
      await act(async () => fireEvent.press(screen.getByText('إنشاء حساب')));
      expect(screen.getByText('تخطي والمتابعة كزائر')).toBeTruthy();

      later();
      await act(async () =>
        fireEvent.press(screen.getByText('تخطي والمتابعة كزائر')),
      );
      expect(screen.getByText('إنشاء حساب')).toBeTruthy();
      // Never another copy of the tabs under the visible one
      expect(tabGroups()).toBe(1);
    }
  });
});
