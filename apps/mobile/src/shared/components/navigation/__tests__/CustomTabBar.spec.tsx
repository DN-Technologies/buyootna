import { fireEvent, render } from '@testing-library/react-native';

import CustomTabBar from '../CustomTabBar';

jest.mock('@/shared/hooks/device/useTabBarHeight', () => ({
  useTabBarHeight: () => ({ tabBarHeight: 80, bottomInset: 0 }),
}));

// The office's tabs, plus screens inside its group that aren't tabs
const ROUTES = [
  'office-home',
  'office-properties',
  'add',
  'office-chats',
  'office-more',
  'office-market',
  '(listing)',
].map((name) => ({ key: `${name}-key`, name }));

const navigate = jest.fn();
const renderBar = (activeName: string) =>
  render(
    <CustomTabBar
      state={
        {
          index: ROUTES.findIndex((r) => r.name === activeName),
          routes: ROUTES,
        } as never
      }
      descriptors={{} as never}
      navigation={
        {
          navigate,
          emit: () => ({ defaultPrevented: false }),
        } as never
      }
      insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
      onOpenPlusSheet={jest.fn()}
    />,
  );

describe('CustomTabBar', () => {
  beforeEach(() => navigate.mockClear());

  it('draws only the tabs, never the screens inside the group', async () => {
    const screen = await renderBar('office-home');
    expect(screen.getAllByText(/الرئيسية|العقارات|المحادثات|المزيد/)).toHaveLength(4);
  });

  // Owner: عقارات السوق showed no tab bar
  it('shows on عقارات السوق, and الرئيسية takes the user back home', async () => {
    const screen = await renderBar('office-market');
    expect(screen.getByText('الرئيسية')).toBeTruthy();
    expect(screen.getAllByText(/الرئيسية|العقارات|المحادثات|المزيد/)).toHaveLength(4);
    await fireEvent.press(screen.getByText('الرئيسية'));
    expect(navigate).toHaveBeenCalledWith('office-home');
  });

  it('a tap on the tab already open does nothing', async () => {
    const screen = await renderBar('office-home');
    await fireEvent.press(screen.getByText('الرئيسية'));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('hides on a screen that keeps no bar', async () => {
    const screen = await renderBar('(listing)');
    expect(screen.queryByText('الرئيسية')).toBeNull();
  });

  // Owner: الطلبات shows how many requests wait for the company
  describe("a company's الطلبات badge", () => {
    const COMPANY = ['home', 'company-requests', 'add', 'company-chats', 'company-more'].map(
      (name) => ({ key: `${name}-key`, name }),
    );
    const renderCompany = (badges?: Record<string, number>) =>
      render(
        <CustomTabBar
          state={{ index: 0, routes: COMPANY } as never}
          descriptors={{} as never}
          navigation={{ navigate, emit: () => ({ defaultPrevented: false }) } as never}
          insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
          onOpenPlusSheet={jest.fn()}
          badges={badges}
        />,
      );

    it('shows the count on the الطلبات icon', async () => {
      const screen = await renderCompany({ 'company-requests': 3 });
      expect(screen.getByTestId('tab-badge-company-requests')).toHaveTextContent('3');
    });

    it('shows 99+ past 99, and nothing at 0', async () => {
      const many = await renderCompany({ 'company-requests': 120 });
      expect(many.getByTestId('tab-badge-company-requests')).toHaveTextContent('99+');
      many.unmount();
      const none = await renderCompany({ 'company-requests': 0 });
      expect(none.queryByTestId('tab-badge-company-requests')).toBeNull();
    });
  });
});
