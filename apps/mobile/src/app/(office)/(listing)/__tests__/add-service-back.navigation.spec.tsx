// With the real router: QA (High) — an office's «+» › «إضافة خدمة», then
// back, opened «إضافة إعلان» (and its form, past the package check) instead
// of the screen it came from.
import { router, Stack, Tabs } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import OfficeListingLayout from '../_layout';

jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  '(office)/_layout': () => (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="office-home" />
      <Tabs.Screen name="office-properties" />
    </Tabs>
  ),
  '(office)/office-home': () => <Text>home-screen</Text>,
  '(office)/office-properties': () => <Text>properties-screen</Text>,
  '(office)/(listing)/_layout': OfficeListingLayout,
  plans: () => <Text>plans-screen</Text>,
  '(office)/(listing)/office-add-listing': () => <Text>add-listing-screen</Text>,
  '(office)/(listing)/office-add-service': () => <Text>add-service-screen</Text>,
};

describe('office: «إضافة خدمة» then back', () => {
  it('from home, back returns home', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-home' });
    await act(async () => router.push('/(office)/(listing)/office-add-service'));
    expect(screen.getByText('add-service-screen')).toBeTruthy();

    await act(async () => router.back());
    expect(screen.getByText('home-screen')).toBeTruthy();
    expect(screen.queryByText('add-listing-screen')).toBeNull();
  });

  it('after «إضافة إعلان» was opened earlier, back still returns where it came from', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-home' });
    await act(async () => router.push('/(office)/(listing)/office-add-listing'));
    await act(async () => router.back());
    expect(screen.getByText('home-screen')).toBeTruthy();

    await act(async () => router.push('/(office)/office-properties'));
    await act(async () => router.push('/(office)/(listing)/office-add-service'));
    expect(screen.getByText('add-service-screen')).toBeTruthy();

    await act(async () => router.back());
    expect(screen.queryByText('add-listing-screen')).toBeNull();
    expect(screen.getByText('properties-screen')).toBeTruthy();

    // The tabs' history still works
    await act(async () => router.back());
    expect(screen.getByText('home-screen')).toBeTruthy();
  });

  it('the other way: an old «إضافة خدمة» never shows under «إضافة إعلان»', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-home' });
    await act(async () => router.push('/(office)/(listing)/office-add-service'));
    await act(async () => router.back());
    await act(async () => router.push('/(office)/(listing)/office-add-listing'));
    expect(screen.getByText('add-listing-screen')).toBeTruthy();

    await act(async () => router.back());
    expect(screen.queryByText('add-service-screen')).toBeNull();
    expect(screen.getByText('home-screen')).toBeTruthy();
  });

  it('leaving the form for /plans keeps it: back returns to the form', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-home' });
    await act(async () => router.push('/(office)/(listing)/office-add-listing'));
    await act(async () => router.push('/plans'));
    expect(screen.getByText('plans-screen')).toBeTruthy();

    await act(async () => router.back());
    expect(screen.getByText('add-listing-screen')).toBeTruthy();
  });
});
