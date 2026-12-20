import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import type { PulseItem } from '@/shared/api/pulse.service';
import { usePulseStore } from '@/shared/components/pulse/pulseStore';

import BusinessHomeBar from '../BusinessHomeBar';
import type { BusinessHubProps } from '../BusinessHub';
import type { HubNumber } from '../types';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('react-native-gesture-handler', () => {
  const chain: Record<string, unknown> = {};
  for (const m of ['activeOffsetX', 'onEnd']) chain[m] = () => chain;
  return {
    GestureDetector: ({ children }: { children: unknown }) => children,
    Gesture: { Pan: () => chain },
  };
});

let mockType: 'COMPANY' | 'OFFICE' = 'COMPANY';
jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({
    avatarUrl: null,
    activeIdentity: { id: 'me', type: mockType },
    displayName: 'دار العقار',
  }),
}));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: unknown) => unknown) =>
    select({ token: 't', activeIdentity: { id: 'me', type: mockType } }),
}));

let mockFlags: Record<string, boolean> = {};
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => mockFlags[key] === true,
}));

const mockPulse = jest.fn();
jest.mock('@/shared/api/pulse.service', () => ({
  pulseService: { getMine: () => mockPulse() },
}));
// Nothing unread: the notch has the gap to itself
jest.mock('@/shared/api/notifications.service', () => ({
  notificationsService: {
    getBadge: jest.fn().mockResolvedValue(0),
    getUnreadCount: jest.fn().mockResolvedValue(0),
  },
}));
const mockShare = jest.fn();
jest.mock('@/shared/utils/helpers/shareProfile', () => ({
  shareProfile: (p: unknown) => mockShare(p),
}));

const story: PulseItem = { kind: 'myStory', count: 128, refId: 'me', hoursLeft: 9, tone: 'gold' };
const COMPANY_PULSE: PulseItem[] = [
  { kind: 'billing', count: 1, refId: null, daysLeft: 3, tone: 'amber' },
  { kind: 'privateRequests', count: 3, refId: null, tone: 'gold' },
  { kind: 'offerAccepted', count: 1, refId: 'r9', tone: 'gold' },
  { kind: 'publicRequests', count: 2, refId: null, tone: 'gold' },
  story,
];
const OFFICE_PULSE: PulseItem[] = [
  { kind: 'adCredits', count: 0, refId: null, tone: 'red' },
  { kind: 'adExpiring', count: 2, refId: null, daysLeft: 0, tone: 'amber' },
  story,
];

const requestsToday = (over: Partial<HubNumber> = {}): HubNumber => ({
  key: 'requestsToday',
  label: 'طلبات وصلت اليوم',
  status: 'ready',
  value: 4,
  ...over,
});

const COMPANY_HUB: BusinessHubProps = { type: 'COMPANY', numbers: [requestsToday()] };
const officeHub = (balance = 1): BusinessHubProps => ({
  type: 'OFFICE',
  adBalance: { status: 'ready', value: balance },
  numbers: [{ key: 'adBalance', label: 'إعلانات متبقية في رصيدك', status: 'ready', value: balance }],
});

const renderBar = (hub: BusinessHubProps = COMPANY_HUB) =>
  render(<BusinessHomeBar hub={hub} onSwitchProfile={jest.fn()} modeSwitch={null} />);

type Screen = Awaited<ReturnType<typeof renderBar>>;

// A phone's bar
const measure = (screen: Screen, width = 343) =>
  act(() => {
    fireEvent(screen.getByTestId('home-bar'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width, height: 44 } },
    });
  });

const openHub = async (screen: Screen) => {
  await waitFor(() => expect(mockPulse).toHaveBeenCalled());
  await fireEvent.press(screen.getByTestId('business-hub-button'));
  return screen.getByTestId('business-hub-panel');
};

const rows = (screen: Screen) =>
  screen.queryAllByTestId(/^business-hub-row-/).map((n) => n.props.testID);

describe('BusinessHomeBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePulseStore.getState().clear();
    mockType = 'COMPANY';
    mockFlags = { 'business-hub': true };
    mockPulse.mockResolvedValue(COMPANY_PULSE);
    mockShare.mockResolvedValue(undefined);
  });

  describe('flag off', () => {
    it.each(['COMPANY', 'OFFICE'] as const)(
      '%s: the middle is empty and the notch is as before; nothing more is asked',
      async (type) => {
        mockType = type;
        mockFlags = {};
        mockPulse.mockResolvedValue(type === 'COMPANY' ? COMPANY_PULSE : OFFICE_PULSE);
        const screen = await renderBar(type === 'COMPANY' ? COMPANY_HUB : officeHub());
        // The notch still takes turns through everything, billing first
        await waitFor(() =>
          screen.getByTestId(type === 'COMPANY' ? 'pulse-notch-billing' : 'pulse-notch-adCredits'),
        );
        expect(screen.queryByTestId('business-hub-button')).toBeNull();
        expect(screen.getByTestId('home-bar-centre').props.children).toBeUndefined();
        // Only the pill's own pulse request
        expect(mockPulse).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('company', () => {
    it('the button counts what needs an answer, and says it', async () => {
      const screen = await renderBar();
      await waitFor(() => screen.getByTestId('business-hub-count'));
      // The bill, three private requests, one accepted offer
      expect(screen.getByTestId('business-hub-count')).toHaveTextContent('5');
      expect(screen.getByTestId('business-hub-button').props.accessibilityLabel).toBe(
        'مركز العمل، 5 أمور تحتاج ردك',
      );
      expect(mockPulse).toHaveBeenCalledTimes(1);
    });

    it('9+ above nine', async () => {
      mockPulse.mockResolvedValue([{ kind: 'privateRequests', count: 14, refId: null, tone: 'gold' }]);
      const screen = await renderBar();
      await waitFor(() =>
        expect(screen.getByTestId('business-hub-count')).toHaveTextContent('9+'),
      );
    });

    it('the notch keeps only the good news: the story and new public requests', async () => {
      const screen = await renderBar();
      await waitFor(() => screen.getByTestId('pulse-notch'));
      await fireEvent.press(screen.getByTestId('pulse-notch'));
      const quick = screen
        .queryAllByTestId(/^pulse-row-/)
        .map((n) => n.props.testID);
      expect(quick).toEqual(['pulse-row-publicRequests', 'pulse-row-myStory']);
    });

    it('the panel: its rows, most urgent first, then «اليوم» and the shortcuts', async () => {
      const screen = await renderBar();
      await openHub(screen);
      expect(rows(screen)).toEqual([
        'business-hub-row-billing',
        'business-hub-row-privateRequests',
        'business-hub-row-offerAccepted',
      ]);
      expect(screen.getByTestId('business-hub-number-requestsToday-value')).toHaveTextContent('4');
      expect(screen.getByTestId('business-hub-number-storyViews-value')).toHaveTextContent('128');
      expect(screen.getByTestId('business-hub-shortcut-clients')).toBeTruthy();
      expect(screen.getByTestId('business-hub-shortcut-share')).toBeTruthy();
    });

    it.each([
      ['billing', '/company-plans'],
      ['privateRequests', { pathname: '/(company)/company-requests', params: { scope: 'company' } }],
      ['offerAccepted', '/(company)/(requests)/r9'],
    ])('the %s row opens its screen and closes the panel', async (kind, href) => {
      const screen = await renderBar();
      await openHub(screen);
      await fireEvent.press(screen.getByTestId(`business-hub-row-${kind}`));
      expect(mockPush).toHaveBeenCalledWith(href);
      expect(screen.queryByTestId('business-hub-panel')).toBeNull();
    });

    it('«قائمة العملاء» opens the client list', async () => {
      const screen = await renderBar();
      await openHub(screen);
      await fireEvent.press(screen.getByTestId('business-hub-shortcut-clients'));
      expect(mockPush).toHaveBeenCalledWith('/company-clients');
      expect(screen.queryByTestId('business-hub-panel')).toBeNull();
    });

    it('«مشاركة ملفي» shares its own profile, then closes', async () => {
      const screen = await renderBar();
      await openHub(screen);
      await fireEvent.press(screen.getByTestId('business-hub-shortcut-share'));
      expect(mockShare).toHaveBeenCalledWith({ id: 'me', type: 'COMPANY', name: 'دار العقار' });
      await waitFor(() => expect(screen.queryByTestId('business-hub-panel')).toBeNull());
    });

    it('nothing waiting: no number, and «لا شيء بانتظارك»', async () => {
      mockPulse.mockResolvedValue([story]);
      const screen = await renderBar();
      await openHub(screen);
      expect(screen.getByTestId('business-hub-nothing')).toHaveTextContent(/لا شيء بانتظارك/);
      expect(screen.queryByTestId('business-hub-count')).toBeNull();
      expect(screen.getByTestId('business-hub-button').props.accessibilityLabel).toBe(
        'مركز العمل، لا شيء بانتظارك',
      );
    });

    it('no live story: says so instead of 0', async () => {
      mockPulse.mockResolvedValue([]);
      const screen = await renderBar();
      await openHub(screen);
      expect(screen.getByTestId('business-hub-number-storyViews-value')).toHaveTextContent('—');
      expect(screen.getByTestId('business-hub-number-storyViews')).toHaveTextContent(/لا قصة منشورة/);
    });

    it('while loading: a spinner and no number, never zeros', async () => {
      mockPulse.mockReturnValue(new Promise(() => {}));
      const screen = await renderBar({
        type: 'COMPANY',
        numbers: [requestsToday({ status: 'loading', value: undefined })],
      });
      await openHub(screen);
      expect(screen.queryByTestId('business-hub-count')).toBeNull();
      expect(screen.getByTestId('business-hub-button').props.accessibilityLabel).toBe('مركز العمل');
      expect(screen.getByTestId('business-hub-needs-loading')).toBeTruthy();
      expect(screen.getByTestId('business-hub-number-requestsToday-loading')).toBeTruthy();
      expect(screen.getByTestId('business-hub-number-storyViews-loading')).toBeTruthy();
      expect(screen.queryByTestId('business-hub-nothing')).toBeNull();
    });

    it('after an error: says so, and tries again', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      mockPulse.mockRejectedValueOnce(new Error('500'));
      const retryRequests = jest.fn();
      const screen = await renderBar({
        type: 'COMPANY',
        numbers: [requestsToday({ status: 'error', value: undefined, retry: retryRequests })],
      });
      await waitFor(() => expect(mockPulse).toHaveBeenCalledTimes(1));
      await openHub(screen);
      await waitFor(() => screen.getByTestId('business-hub-needs-error'));
      expect(screen.queryByTestId('business-hub-count')).toBeNull();
      expect(screen.queryByTestId('business-hub-nothing')).toBeNull();
      expect(screen.getByTestId('business-hub-number-requestsToday')).toHaveTextContent(/تعذّر التحميل/);

      await fireEvent.press(screen.getByTestId('business-hub-number-requestsToday'));
      expect(retryRequests).toHaveBeenCalled();
      await fireEvent.press(screen.getByTestId('business-hub-needs-error-retry'));
      await waitFor(() => expect(rows(screen)).toHaveLength(3));
      expect(mockPulse).toHaveBeenCalledTimes(2);
      warn.mockRestore();
    });

    it('a tap outside closes the panel', async () => {
      const screen = await renderBar();
      await openHub(screen);
      await fireEvent.press(screen.getByTestId('business-hub-backdrop'));
      expect(screen.queryByTestId('business-hub-panel')).toBeNull();
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe('office', () => {
    beforeEach(() => {
      mockType = 'OFFICE';
      mockPulse.mockResolvedValue(OFFICE_PULSE);
    });

    it('its rows: ads ending, then credits; the count; its figures', async () => {
      const screen = await renderBar(officeHub(1));
      await openHub(screen);
      // One ad left (a free one): amber, after the ads ending today
      expect(rows(screen)).toEqual(['business-hub-row-adExpiring', 'business-hub-row-adCredits']);
      expect(screen.getByTestId('business-hub-row-adCredits')).toHaveTextContent(/بقي إعلان واحد/);
      expect(screen.getByTestId('business-hub-count')).toHaveTextContent('3');
      expect(screen.getByTestId('business-hub-number-adBalance-value')).toHaveTextContent('1');
      expect(screen.getByTestId('business-hub-number-storyViews-value')).toHaveTextContent('128');
    });

    it("with ads left in its balance, «out of credits» isn't there", async () => {
      const screen = await renderBar(officeHub(4));
      await openHub(screen);
      expect(rows(screen)).toEqual(['business-hub-row-adExpiring']);
    });

    it.each([
      ['adExpiring', '/(office)/office-properties'],
      ['adCredits', '/plans'],
    ])('the %s row opens its screen', async (kind, href) => {
      const screen = await renderBar(officeHub(0));
      await openHub(screen);
      await fireEvent.press(screen.getByTestId(`business-hub-row-${kind}`));
      expect(mockPush).toHaveBeenCalledWith(href);
    });

    it('the client list only with Business Stories, as in «المزيد»', async () => {
      const screen = await renderBar(officeHub());
      await openHub(screen);
      expect(screen.queryByTestId('business-hub-shortcut-clients')).toBeNull();
      await fireEvent.press(screen.getByTestId('business-hub-shortcut-share'));
      expect(mockShare).toHaveBeenCalledWith({ id: 'me', type: 'OFFICE', name: 'دار العقار' });
    });

    it('with Business Stories, the client list too', async () => {
      mockFlags = { 'business-hub': true, 'business-stories': true };
      const screen = await renderBar(officeHub());
      await openHub(screen);
      await fireEvent.press(screen.getByTestId('business-hub-shortcut-clients'));
      expect(mockPush).toHaveBeenCalledWith('/company-clients');
    });

    it('the balance still loading: no number yet', async () => {
      const screen = await renderBar({
        type: 'OFFICE',
        adBalance: { status: 'loading' },
        numbers: [{ key: 'adBalance', label: 'إعلانات متبقية في رصيدك', status: 'loading' }],
      });
      await waitFor(() => expect(mockPulse).toHaveBeenCalled());
      expect(screen.queryByTestId('business-hub-count')).toBeNull();
    });

    it('the notch keeps only the story', async () => {
      const screen = await renderBar(officeHub(0));
      await waitFor(() => screen.getByTestId('pulse-notch-myStory'));
      await act(() => new Promise((r) => setTimeout(r, 0)));
      expect(screen.queryByTestId('pulse-notch-adCredits')).toBeNull();
    });
  });

  describe('the panel and the pill are never open together', () => {
    it('on a phone, the open pill hides the button', async () => {
      const screen = await renderBar();
      await measure(screen);
      await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
      expect(
        screen.getByTestId('home-bar-centre', { includeHiddenElements: true }).props.pointerEvents,
      ).toBe('none');
    });

    it('on a tablet too, where both would fit', async () => {
      const screen = await renderBar();
      await measure(screen, 648);
      await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
      expect(
        screen.getByTestId('home-bar-centre', { includeHiddenElements: true }).props.pointerEvents,
      ).toBe('none');
    });

    it('the pill opening (a tap on its way) closes the panel', async () => {
      const screen = await renderBar();
      await measure(screen, 648);
      await openHub(screen);
      await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
      expect(screen.queryByTestId('business-hub-panel')).toBeNull();
      // Closed again, the panel stays closed until asked
      await fireEvent.press(screen.getByTestId('avatar-pill-toggle'));
      expect(screen.queryByTestId('business-hub-panel')).toBeNull();
    });
  });
});
