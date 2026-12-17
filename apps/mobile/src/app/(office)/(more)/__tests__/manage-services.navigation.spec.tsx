// With the real router: back inside «ادارة الخدمات» goes one step at a time
import { router, Stack, Tabs } from 'expo-router';
import { act, renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import OfficeMoreLayout from '../_layout';

jest.unmock('expo-router');
jest.unmock('react-native-safe-area-context');

const page = (name: string) => () => <Text>{name}</Text>;
const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  '(office)/_layout': () => (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="office-more" />
    </Tabs>
  ),
  '(office)/office-more': page('more'),
  '(office)/(more)/_layout': OfficeMoreLayout,
  '(office)/(more)/office-services': page('services'),
  '(office)/(more)/office-new-service': page('new-service'),
  '(office)/(more)/office-service/[id]': page('service'),
  '(office)/(more)/office-edit-service/[id]': page('edit-service'),
};
const go = (href: string) => act(async () => router.push(href as never));
const back = () => act(async () => router.back());

describe('ادارة الخدمات: back', () => {
  it('edit › service › services › المزيد', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-more' });
    await go('/(office)/(more)/office-services');
    await go('/(office)/(more)/office-service/s1');
    await go('/(office)/(more)/office-edit-service/s1');
    expect(screen.getByText('edit-service')).toBeTruthy();
    for (const name of ['service', 'services', 'more']) {
      await back();
      expect(screen.getByText(name)).toBeTruthy();
    }
  });

  it('the add form returns to the list', async () => {
    const screen = await renderRouter(routes, { initialUrl: '/(office)/office-more' });
    await go('/(office)/(more)/office-services');
    await go('/(office)/(more)/office-new-service');
    expect(screen.getByText('new-service')).toBeTruthy();
    await back();
    expect(screen.getByText('services')).toBeTruthy();
  });
});
