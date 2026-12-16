// With the real router: QA (High) — an office added a service, tapped
// «عرض الخدمة», and the profile's back did nothing: replace() from the form
// had replaced the whole office group, so nothing was behind the profile.
import { router, Stack, Tabs } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { showOfficeProfileAfterService } from '../showOfficeProfile';

jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  '(office)/_layout': () => (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="office-home" />
      <Tabs.Screen name="office-more" />
    </Tabs>
  ),
  '(office)/office-home': () => <Text>home-screen</Text>,
  '(office)/office-more': () => <Text>more-screen</Text>,
  '(office)/(listing)/_layout': () => <Stack screenOptions={{ headerShown: false }} />,
  '(office)/(listing)/office-add-service': () => <Text>add-service-screen</Text>,
  'office/[id]': () => <Text>office-profile</Text>,
};

describe('office: «إضافة خدمة» › «عرض الخدمة» › back', () => {
  it('back leaves the profile for where the form was opened (المزيد)', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-home' });
    await act(async () => router.push('/(office)/office-more'));
    await act(async () => router.push('/(office)/(listing)/office-add-service'));
    expect(screen.getByText('add-service-screen')).toBeTruthy();

    await act(async () => showOfficeProfileAfterService('off-1'));
    expect(screen.getByText('office-profile')).toBeTruthy();
    expect(router.canGoBack()).toBe(true);

    await act(async () => router.back());
    expect(screen.getByText('more-screen')).toBeTruthy();
    expect(screen.queryByText('add-service-screen')).toBeNull();
  });

  it('the old replace() left nothing behind the profile', async () => {
    await renderRouter(routes, { initialUrl: '/(office)/office-home' });
    await act(async () => router.push('/(office)/(listing)/office-add-service'));
    await act(async () => router.replace('/office/off-1'));
    // Why the profile's back now falls back to home when this is false
    expect(router.canGoBack()).toBe(false);
  });
});
