import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import type { ClientPreference, SharedAlert } from '@/shared/api/preferences.service';
import { showAlert } from '@/shared/utils/alert';

import ClientPreferenceFormScreen from '../preferences/ClientPreferenceFormScreen';
import ClientPreferencesSection from '../preferences/ClientPreferencesSection';
import PreferenceSharesScreen from '../preferences/PreferenceSharesScreen';
import SharedFromScreen from '../preferences/SharedFromScreen';
import { PREFS_TEXT } from '../preferences/strings';
import { preferenceRows } from '../preferences/summary';
import { useSharePreferences } from '../preferences/useSharePreferences';

// Business Stories D1 «التفضيلات»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, View: V } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
    return <V>{props.children}</V>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }: { children: React.ReactNode }) => <V>{children}</V>,
    BottomSheetScrollView: ScrollView,
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View: V } = require('react-native');
  return {
    SafeAreaView: V,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
jest.mock('expo-image', () => {
  const { View: V } = require('react-native');
  return { Image: V };
});
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => true }));
let mockPersona: { id: string; type: string } = { id: 'me', type: 'OFFICE' };
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) =>
    pick({ activeIdentity: mockPersona, user: { id: 'u-me' } }),
}));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
const mockPrefs = {
  forClient: jest.fn(),
  record: jest.fn(),
  clear: jest.fn(),
  received: jest.fn(),
  receivedFrom: jest.fn(),
  dismiss: jest.fn(),
  myShares: jest.fn(),
  shareState: jest.fn(),
  share: jest.fn(),
  revoke: jest.fn(),
};
jest.mock('@/shared/api/preferences.service', () => ({
  preferencesService: new Proxy(
    {},
    { get: (_, k: string) => (...a: unknown[]) => (mockPrefs as any)[k](...a) },
  ),
}));
const mockAddUser = jest.fn();
jest.mock('@/shared/api/companyClients.service', () => ({
  companyClientsService: { addUser: (...a: unknown[]) => mockAddUser(...a) },
}));

const alert: SharedAlert = {
  id: 'a1',
  type: 'PROPERTIES',
  operationType: 'SALE',
  governorateId: 'hawally',
  areaId: null,
  categoryId: 'apartment',
  price: 90000,
  rentValue: null,
  areaSize: null,
  rooms: 3,
  baths: null,
  floors: null,
  requestYear: null,
  requiredYear: null,
  amenities: [],
  createdAt: '2026-12-18T10:00:00Z',
};
const recorded: ClientPreference = {
  intent: 'RENT',
  categories: ['APARTMENT'],
  governorateIds: ['hawally'],
  areaIds: [],
  budgetMin: null,
  budgetMax: 500,
  bedsMin: 2,
  notes: null,
};

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
const renderQ = async (ui: React.ReactElement) => render(ui, { wrapper });

beforeEach(() => {
  jest.clearAllMocks();
  mockPersona = { id: 'me', type: 'OFFICE' };
  mockParams = {};
});

describe('preferenceRows', () => {
  it('turns what was noted into readable rows', async () => {
    expect(preferenceRows(recorded)).toEqual([
      { label: 'نوع العرض', value: 'إيجار' },
      { label: 'نوع العقار', value: 'شقة' },
      { label: 'المحافظات', value: 'حولي' },
      { label: 'الميزانية', value: 'حتى 500 د.ك' },
      { label: 'الغرف', value: '2+' },
    ]);
  });

  it('nothing noted, no rows', async () => {
    expect(
      preferenceRows({ ...recorded, intent: null, categories: [], governorateIds: [], budgetMax: null, bedsMin: null }),
    ).toEqual([]);
  });
});

describe('ClientPreferencesSection', () => {
  it('shows what was noted, and the searches the client shared, marked', async () => {
    mockPrefs.forClient.mockResolvedValue({
      recorded,
      shared: { sharedAt: '2026-12-18T10:00:00Z', alerts: [alert] },
    });
    await renderQ(<ClientPreferencesSection clientId="c1" />);
    expect(await screen.findByText('حتى 500 د.ك')).toBeTruthy();
    expect(screen.getByText(PREFS_TEXT.sharedBadge)).toBeTruthy();
    expect(screen.getByTestId('shared-alert-a1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('client-preferences-edit'));
    expect(mockRouter.push).toHaveBeenCalledWith('/client-preferences/c1');
  });

  it('without a share: no searches, and «إضافة تفضيلات»', async () => {
    mockPrefs.forClient.mockResolvedValue({ recorded: null, shared: null });
    await renderQ(<ClientPreferencesSection clientId="c1" />);
    expect(await screen.findByText(PREFS_TEXT.recordedEmpty)).toBeTruthy();
    expect(screen.getByText(PREFS_TEXT.record)).toBeTruthy();
    expect(screen.queryByTestId('client-preferences-shared')).toBeNull();
  });
});

describe('ClientPreferenceFormScreen', () => {
  it('starts from what was saved and saves the changes', async () => {
    mockParams = { id: 'c1' };
    mockPrefs.forClient.mockResolvedValue({ recorded, shared: null });
    mockPrefs.record.mockResolvedValue(recorded);
    await renderQ(<ClientPreferenceFormScreen />);
    await screen.findByTestId('prefs-category-APARTMENT');
    await fireEvent.press(screen.getByTestId('prefs-category-HOUSE'));
    await fireEvent.press(screen.getByTestId('prefs-intent-SALE'));
    await fireEvent.changeText(screen.getByTestId('prefs-notes'), ' دور أرضي ');
    await fireEvent.press(screen.getByTestId('prefs-save'));
    await waitFor(() =>
      expect(mockPrefs.record).toHaveBeenCalledWith('c1', {
        intent: 'SALE',
        categories: ['APARTMENT', 'HOUSE'],
        governorateIds: ['hawally'],
        areaIds: [],
        budgetMin: null,
        budgetMax: 500,
        bedsMin: 2,
        notes: 'دور أرضي',
      }),
    );
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
  });

  it('refuses a minimum budget above the maximum', async () => {
    mockParams = { id: 'c1' };
    mockPrefs.forClient.mockResolvedValue({ recorded: null, shared: null });
    await renderQ(<ClientPreferenceFormScreen />);
    await fireEvent.changeText(await screen.findByTestId('prefs-budget-min'), '900');
    await fireEvent.changeText(screen.getByTestId('prefs-budget-max'), '500');
    await fireEvent.press(screen.getByTestId('prefs-save'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', PREFS_TEXT.budgetOrder);
    expect(mockPrefs.record).not.toHaveBeenCalled();
  });
});

describe('SharedFromScreen: seen before they are a client', () => {
  const from = {
    customer: { id: 'cust', name: 'سارة', avatarUrl: null },
    clientId: null,
    sharedAt: '2026-12-18T10:00:00Z',
    alerts: [alert],
  };

  it('adds them to the book and opens their page', async () => {
    mockParams = { id: 'cust' };
    mockPrefs.receivedFrom.mockResolvedValue(from);
    mockAddUser.mockResolvedValue({ id: 'c9' });
    await renderQ(<SharedFromScreen />);
    expect(await screen.findByTestId('shared-alert-a1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('shared-from-add'));
    await waitFor(() => expect(mockAddUser).toHaveBeenCalledWith('cust'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/company-client/c9'));
  });

  it('«تجاهل» takes them off the list', async () => {
    mockParams = { id: 'cust' };
    mockPrefs.receivedFrom.mockResolvedValue(from);
    mockPrefs.dismiss.mockResolvedValue(undefined);
    await renderQ(<SharedFromScreen />);
    await fireEvent.press(await screen.findByTestId('shared-from-ignore'));
    await waitFor(() => expect(mockPrefs.dismiss).toHaveBeenCalledWith('cust'));
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(mockAddUser).not.toHaveBeenCalled();
  });

  it('already a client: only «فتح صفحة العميل»', async () => {
    mockParams = { id: 'cust' };
    mockPrefs.receivedFrom.mockResolvedValue({ ...from, clientId: 'c1' });
    await renderQ(<SharedFromScreen />);
    await fireEvent.press(await screen.findByTestId('shared-from-open'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/company-client/c1');
    expect(screen.queryByTestId('shared-from-add')).toBeNull();
  });

  it('a stopped share says so', async () => {
    mockParams = { id: 'cust' };
    mockPrefs.receivedFrom.mockRejectedValue(new Error('404'));
    await renderQ(<SharedFromScreen />);
    expect(await screen.findByTestId('shared-from-gone')).toBeTruthy();
  });
});

function ShareHost({ business }: { business: { id: string; name: string; userId?: string } }) {
  const { options, sheet } = useSharePreferences(business);
  return (
    <View>
      {options.map((o) => (
        <TouchableOpacity key={o.key} testID={`option-${o.key}`} onPress={o.onPress}>
          <Text>{o.label}</Text>
        </TouchableOpacity>
      ))}
      {sheet}
    </View>
  );
}

describe('useSharePreferences: «شارك تفضيلاتي» on a business page', () => {
  const office = { id: 'biz', name: 'مكتب الندى', userId: 'u-biz' };

  it('a business persona, or its own page, gets no option', async () => {
    await renderQ(<ShareHost business={office} />);
    expect(screen.queryByTestId('option-share-preferences')).toBeNull();
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    await renderQ(<ShareHost business={{ ...office, userId: 'u-me' }} />);
    expect(screen.queryByTestId('option-share-preferences')).toBeNull();
  });

  it('lists exactly what is shared, then shares', async () => {
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    mockPrefs.shareState.mockResolvedValue({ shared: false, sharedAt: null, alerts: [alert] });
    mockPrefs.share.mockResolvedValue(undefined);
    await renderQ(<ShareHost business={office} />);
    await fireEvent.press(screen.getByTestId('option-share-preferences'));
    expect(await screen.findByText(PREFS_TEXT.consent('مكتب الندى'))).toBeTruthy();
    expect(screen.getByTestId('shared-alert-a1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('share-preferences-share'));
    await waitFor(() => expect(mockPrefs.share).toHaveBeenCalledWith('biz'));
  });

  it('nothing to share: says so and the button is off', async () => {
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    mockPrefs.shareState.mockResolvedValue({ shared: false, sharedAt: null, alerts: [] });
    await renderQ(<ShareHost business={office} />);
    await fireEvent.press(screen.getByTestId('option-share-preferences'));
    expect(await screen.findByText(PREFS_TEXT.consentNone)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('share-preferences-share'));
    expect(mockPrefs.share).not.toHaveBeenCalled();
  });

  it('a refusal shows its message and «إعادة المحاولة», not a spinner', async () => {
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    mockPrefs.shareState.mockRejectedValueOnce({
      response: { data: { message: 'الحساب غير موجود' } },
    });
    mockPrefs.shareState.mockResolvedValueOnce({ shared: false, sharedAt: null, alerts: [alert] });
    await renderQ(<ShareHost business={office} />);
    await fireEvent.press(screen.getByTestId('option-share-preferences'));
    expect(await screen.findByText('الحساب غير موجود')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('share-preferences-retry'));
    expect(await screen.findByTestId('share-preferences-share')).toBeTruthy();
  });

  it('shared already: «إيقاف المشاركة»', async () => {
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    mockPrefs.shareState.mockResolvedValue({
      shared: true,
      sharedAt: '2026-12-18T10:00:00Z',
      alerts: [alert],
    });
    mockPrefs.revoke.mockResolvedValue(undefined);
    await renderQ(<ShareHost business={office} />);
    await fireEvent.press(screen.getByTestId('option-share-preferences'));
    await fireEvent.press(await screen.findByTestId('share-preferences-stop'));
    await waitFor(() => expect(mockPrefs.revoke).toHaveBeenCalledWith('biz'));
  });
});

describe('PreferenceSharesScreen: Settings › «مشاركة التفضيلات»', () => {
  it('lists who sees the searches; stopping asks first', async () => {
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    mockPrefs.myShares.mockResolvedValue([
      {
        business: { id: 'biz', type: 'OFFICE', name: 'مكتب الندى', avatarUrl: null },
        sharedAt: '2026-12-18T10:00:00Z',
      },
    ]);
    mockPrefs.revoke.mockResolvedValue(undefined);
    (showAlert as jest.Mock).mockImplementation((_t, _m, buttons?: { onPress?: () => void }[]) =>
      buttons?.[1]?.onPress?.(),
    );
    await renderQ(<PreferenceSharesScreen />);
    await fireEvent.press(await screen.findByTestId('preference-share-stop-biz'));
    expect(showAlert).toHaveBeenCalledWith(
      PREFS_TEXT.stopButton,
      PREFS_TEXT.stopConfirm('مكتب الندى'),
      expect.any(Array),
    );
    await waitFor(() => expect(mockPrefs.revoke).toHaveBeenCalledWith('biz'));
  });

  it('none: says so', async () => {
    mockPersona = { id: 'me', type: 'INDIVIDUAL' };
    mockPrefs.myShares.mockResolvedValue([]);
    await renderQ(<PreferenceSharesScreen />);
    expect(await screen.findByTestId('preference-shares-empty')).toBeTruthy();
  });
});
