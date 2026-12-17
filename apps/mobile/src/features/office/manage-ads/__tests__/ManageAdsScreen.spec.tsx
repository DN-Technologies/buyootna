// QA (High): المزيد › الاعلانات opened the عقارات tab instead of its own screen
import { fireEvent, render } from '@testing-library/react-native';

import ManageAdsScreen from '../ManageAdsScreen';

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
}));
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mockStart = jest.fn();
jest.mock('@/features/office/components/add/useOfficeStartNewAd', () => ({
  useOfficeStartNewAd: () => ({ start: mockStart, sheets: null, checking: false }),
}));
jest.mock('@/features/individual/hooks/useActivityToast', () => ({
  useActivityToast: () => ({ triggerToast: jest.fn(), showToast: false, toastMessage: '' }),
}));

let mockData: Record<string, unknown>;
const mockRun = jest.fn(async (..._args: unknown[]) => true);
jest.mock('@/features/office/properties/useOfficeProperties', () => ({
  useOfficeProperties: () => mockData,
  useOfficeBulkActions: () => ({ run: mockRun, isWorking: false }),
}));

const mockChange = jest.fn();
let mockSettings: Record<string, unknown>;
jest.mock('../useOfficeAdSettings', () => ({
  useOfficeAdSettings: () => mockSettings,
}));

// The confirm sheet records what it asks, and runs it only when told to
let mockAsked: { kind: string } | null = null;
let mockConfirm: () => unknown = () => {};
jest.mock('@/features/office/properties/components/OfficeConfirmSheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const Sheet = forwardRef((_props: unknown, ref: unknown) => {
    useImperativeHandle(ref, () => ({
      confirm: (confirm: { kind: string }, onConfirm: () => void) => {
        mockAsked = confirm;
        mockConfirm = onConfirm;
      },
    }));
    return null;
  });
  return { __esModule: true, default: Sheet };
});

const setData = (over: Record<string, unknown> = {}) => {
  mockData = {
    ads: [],
    drafts: [],
    archived: [],
    isLoading: false,
    isDashboardLoading: false,
    error: null,
    refetch: jest.fn(),
    dashboard: { billing: { adsRemaining: 0, freeAdsRemaining: 0 } },
    ...over,
  };
};

beforeEach(() => {
  jest.clearAllMocks();
  mockAsked = null;
  mockSettings = {
    settings: { allowCall: true, notifyExpiry: true, notifyMessages: false },
    isLoading: false,
    error: null,
    refetch: jest.fn(),
    change: mockChange,
  };
});

describe('ادارة الاعلانات', () => {
  it('no ad and no package: «استعرض الباقات» opens the plans, no settings', async () => {
    setData();
    const screen = await render(<ManageAdsScreen />);
    expect(screen.queryByText('التواصل')).toBeNull();
    await fireEvent.press(screen.getByText('استعرض الباقات'));
    expect(mockPush).toHaveBeenCalledWith('/plans');
  });

  it.each([
    { adsRemaining: 3, freeAdsRemaining: 0 },
    { adsRemaining: 0, freeAdsRemaining: 1 },
  ])('no ad, %j left: «إضافة إعلان» starts one', async (billing) => {
    setData({ dashboard: { billing } });
    const screen = await render(<ManageAdsScreen />);
    await fireEvent.press(screen.getByText('إضافة إعلان'));
    expect(mockStart).toHaveBeenCalled();
  });

  it('shows the saved switches, and saves a change', async () => {
    setData({ ads: [{ id: 'a' }] });
    const screen = await render(<ManageAdsScreen />);
    const checked = (id: string) =>
      screen.getByTestId(id).props.accessibilityState.checked;
    expect(checked('manage-ads-call')).toBe(true);
    expect(checked('manage-ads-messages')).toBe(false);

    await fireEvent.press(screen.getByTestId('manage-ads-call'));
    expect(mockChange).toHaveBeenCalledWith('allowCall', false);
  });

  // Offices are never reached by WhatsApp: the switch would do nothing
  it('has no WhatsApp switch', async () => {
    setData({ ads: [{ id: 'a' }] });
    const screen = await render(<ManageAdsScreen />);
    expect(screen.queryByText(/واتساب/)).toBeNull();
  });

  it('hide all asks first, then hides only the shown ads', async () => {
    setData({ ads: [{ id: 'a' }, { id: 'b', isHidden: true }] });
    const screen = await render(<ManageAdsScreen />);
    await fireEvent.press(screen.getByTestId('manage-ads-hide-all'));
    expect(mockAsked).toEqual({ kind: 'hideAll', scope: 'all' });
    expect(mockRun).not.toHaveBeenCalled();
    await mockConfirm();
    expect(mockRun).toHaveBeenCalledWith('hide', ['a']);
  });

  it('delete all asks first, then deletes the live ads', async () => {
    setData({ ads: [{ id: 'a' }, { id: 'b', isHidden: true }] });
    const screen = await render(<ManageAdsScreen />);
    await fireEvent.press(screen.getByTestId('manage-ads-delete-all'));
    expect(mockRun).not.toHaveBeenCalled();
    await mockConfirm();
    expect(mockRun).toHaveBeenCalledWith('delete', ['a', 'b']);
  });

  it('only archived ads: the settings, without hide or delete', async () => {
    setData({ archived: [{ id: 'old' }] });
    const screen = await render(<ManageAdsScreen />);
    expect(screen.getByText('التواصل')).toBeTruthy();
    expect(screen.queryByText('اجراءات اضافية')).toBeNull();
  });

  it('a failed load offers a retry, never wrong switches', async () => {
    setData({ ads: [{ id: 'a' }] });
    mockSettings = { ...mockSettings, settings: undefined, error: new Error('x') };
    const screen = await render(<ManageAdsScreen />);
    expect(screen.queryByTestId('manage-ads-call')).toBeNull();
    await fireEvent.press(screen.getByTestId('manage-ads-retry'));
    expect(mockSettings.refetch).toHaveBeenCalled();
  });
});
