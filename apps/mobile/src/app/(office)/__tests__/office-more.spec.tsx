import {
  act,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react-native';
import { router } from 'expo-router';

import { useAuthStore } from '@/shared/store/useAuthStore';
import { useChatStore } from '@/shared/store/useChatStore';

import OfficeMoreScreen from '../office-more';

// «طلب التوثيق» has its own specs (features/company/verification)
jest.mock('@/features/company/verification/CompanyVerificationAction', () => {
  const { Text } = jest.requireActual('react-native');
  return { __esModule: true, default: () => <Text>طلب توثيق</Text> };
});

// The map picker pulls in the native map, which Jest can't load
jest.mock('@/shared/components/map/MapPickerModal', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@gorhom/bottom-sheet');

// Business Stories (A3: offices get «قائمة العملاء»), off unless a test says
let mockBusinessStories = false;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => key === 'business-stories' && mockBusinessStories,
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  useRouter: () => jest.requireMock('expo-router').router,
  useLocalSearchParams: () => ({}),
}));

// The sign-out sheet, reduced to the props the screen gives it
let mockLogoutSheetProps: { onLogout: () => void | Promise<void> };
jest.mock('@/features/auth/components/LogoutBottomSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: forwardRef((props: typeof mockLogoutSheetProps, _ref: unknown) => {
      mockLogoutSheetProps = props;
      return null;
    }),
  };
});

jest.mock('@/shared/store/useAuthStore', () => ({
  ...jest.requireActual('@/shared/store/useAuthStore'),
  useAuthStore: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 })),
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect: () => void) => effect(),
}));

jest.mock('@/shared/store/useChatStore', () => ({
  useChatStore: jest.fn(),
}));

const mockUseAuthStore = useAuthStore as unknown as jest.Mock;
const mockUseChatStore = useChatStore as unknown as jest.Mock;

describe('OfficeMoreScreen (Figma Design Implementation 4494:136610)', () => {
  const mockIdentity = {
    id: 'office-123',
    type: 'OFFICE' as const,
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    officeData: {
      name: 'المنار للعقارات',
      logoUrl: 'https://example.com/logo.png',
      licenseNumber: '2454685',
      about:
        'مكتب متخصص في بيع وتأجير العقارات السكنية والتجارية مع خدمات استشارية متكاملة.',
      hqLocation: 'السالمية • شمال غرب صليبيخات',
      isVerified: true,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuthStore.mockReturnValue({
      user: { id: 'u1', email: 'test@example.com' },
      activeIdentity: mockIdentity,
      identities: [mockIdentity],
      token: 'jwt-token',
      refreshProfile: jest.fn(),
      logout: jest.fn(),
    });
    mockUseChatStore.mockImplementation((selector: any) =>
      selector({
        conversations: [{ id: 'conv-1', unreadCount: 3 }],
        loadConversations: jest.fn(),
      })
    );
  });

  it('الاعلانات opens «ادارة الاعلانات», not the عقارات tab (QA)', async () => {
    const { getByTestId } = await render(<OfficeMoreScreen />);
    await fireEvent.press(getByTestId('more-ads'));
    expect(router.push).toHaveBeenCalledWith('/(office)/(more)/office-manage-ads');
  });

  it('renders all sections and items matching Figma 4494:136610', async () => {
    const { getByText, getAllByText } = await render(<OfficeMoreScreen />);

    // Header card
    expect(getAllByText('المنار للعقارات')[0]).toBeTruthy();
    expect(getAllByText('مكتب')[0]).toBeTruthy();
    expect(getByText('الرخصة: 2454685')).toBeTruthy();
    expect(
      getByText(
        'مكتب متخصص في بيع وتأجير العقارات السكنية والتجارية مع خدمات استشارية متكاملة.'
      )
    ).toBeTruthy();
    expect(getByText('السالمية • شمال غرب صليبيخات')).toBeTruthy();
    expect(getByText('تعديل')).toBeTruthy();

    // Section 1: إدارة الأعمال
    expect(getByText('ادارة الأعمال')).toBeTruthy();
    expect(getByText('الاعلانات')).toBeTruthy();
    expect(getByText('الخدمات')).toBeTruthy();

    // Section 2: نشاطي
    expect(getByText('نشاطي')).toBeTruthy();
    expect(getByText('المحادثات')).toBeTruthy();
    expect(getByText('المفضلة')).toBeTruthy();

    // Section 3: التقييمات
    expect(getByText('التقييمات')).toBeTruthy();
    expect(getByText('التقييمات والمراجعات')).toBeTruthy();

    // Section 4: الحساب والاشتراك
    expect(getByText('الحساب والاشتراك')).toBeTruthy();
    expect(getByText('الباقات')).toBeTruthy();
    expect(getByText('رصيد الحساب')).toBeTruthy();
    expect(getByText('الفواتير')).toBeTruthy();

    // Section 5: الإعدادات
    expect(getByText('الإعدادات')).toBeTruthy();
    expect(getByText('اعدادات الحساب')).toBeTruthy();

    // Logout & Footer
    expect(getAllByText('تسجيل الخروج')[0]).toBeTruthy();
    expect(getByText('تم انشاء وتطوير التطبيق بواسطة دار النخبة')).toBeTruthy();
  });

  it('a new office shows only what it entered: no made-up licence, bio, address or unread chats (owner QA)', async () => {
    const fresh = {
      ...mockIdentity,
      officeData: { name: 'الفروانيه العقاريه', isVerified: false },
    };
    mockUseAuthStore.mockReturnValue({
      user: { id: 'u1', email: 'test@example.com' },
      activeIdentity: fresh,
      identities: [fresh],
      token: 'jwt-token',
      refreshProfile: jest.fn(),
      logout: jest.fn(),
    });
    mockUseChatStore.mockImplementation((selector: any) =>
      selector({ conversations: [], loadConversations: jest.fn() }),
    );
    const { queryByText, queryByTestId, getAllByText } = await render(<OfficeMoreScreen />);

    expect(getAllByText('الفروانيه العقاريه')[0]).toBeTruthy();
    expect(queryByTestId('office-profile-license')).toBeNull();
    expect(queryByText(/2454685/)).toBeNull();
    expect(queryByTestId('office-profile-description')).toBeNull();
    expect(queryByText(/صليبيخات/)).toBeNull();
    expect(queryByText('3')).toBeNull();
  });

  it('has no «قائمة العملاء» while Business Stories is off', async () => {
    mockBusinessStories = false;
    const { queryByText } = await render(<OfficeMoreScreen />);
    expect(queryByText('قائمة العملاء')).toBeNull();
  });

  it('opens the client book from «قائمة العملاء» with Business Stories on', async () => {
    mockBusinessStories = true;
    const { getByText } = await render(<OfficeMoreScreen />);
    await fireEvent.press(getByText('قائمة العملاء'));
    expect(router.push).toHaveBeenCalledWith('/company-clients');
    mockBusinessStories = false;
  });

  it('has no «العملاء المحتملون» while Business Stories is off', async () => {
    mockBusinessStories = false;
    const { queryByText } = await render(<OfficeMoreScreen />);
    expect(queryByText('العملاء المحتملون')).toBeNull();
  });

  it('opens the leads from «العملاء المحتملون» with Business Stories on', async () => {
    mockBusinessStories = true;
    const { getByText } = await render(<OfficeMoreScreen />);
    await fireEvent.press(getByText('العملاء المحتملون'));
    expect(router.push).toHaveBeenCalledWith('/leads');
    mockBusinessStories = false;
  });

  it('opens «الأسئلة» with Business Stories on, none while off (C3)', async () => {
    mockBusinessStories = true;
    const { getByText } = await render(<OfficeMoreScreen />);
    await fireEvent.press(getByText('الأسئلة'));
    expect(router.push).toHaveBeenCalledWith('/questions');
    mockBusinessStories = false;
  });

  it('opens «أوقات المعاينة» with Business Stories on (B3)', async () => {
    mockBusinessStories = true;
    const { getByText } = await render(<OfficeMoreScreen />);
    await fireEvent.press(getByText('أوقات المعاينة'));
    expect(router.push).toHaveBeenCalledWith('/viewing-hours');
    mockBusinessStories = false;
  });

  it('has no «الأسئلة» while Business Stories is off (C3)', async () => {
    mockBusinessStories = false;
    const { queryByText } = await render(<OfficeMoreScreen />);
    expect(queryByText('الأسئلة')).toBeNull();
  });

  it('navigates when pressing menu items and edit profile', async () => {
    const { getByText } = await render(<OfficeMoreScreen />);

    await fireEvent.press(getByText('تعديل'));
    expect(router.push).toHaveBeenCalledWith('/office-edit-profile');

    await fireEvent.press(getByText('الاعلانات'));
    expect(router.push).toHaveBeenCalledWith('/(office)/(more)/office-manage-ads');

    // The office's own «إضافة خدمة», never the company's with «التخصص»
    await fireEvent.press(getByText('الخدمات'));
    expect(router.push).toHaveBeenCalledWith(
      '/(office)/(listing)/office-add-service',
    );
    expect(router.push).not.toHaveBeenCalledWith('/add-service');

    // Figma 11312:196301: the requests sent to the office
    await fireEvent.press(getByText('طلبات الخدمات'));
    expect(router.push).toHaveBeenCalledWith('/(office)/(more)/office-requests');

    await fireEvent.press(getByText('المحادثات'));
    expect(router.push).toHaveBeenCalledWith('/(office)/office-chats');

    await fireEvent.press(getByText('المفضلة'));
    expect(router.push).toHaveBeenCalledWith('/favorites');

    await fireEvent.press(getByText('التقييمات والمراجعات'));
    expect(router.push).toHaveBeenCalledWith('/reviews');

    await fireEvent.press(getByText('الباقات'));
    expect(router.push).toHaveBeenCalledWith('/plans');

    await fireEvent.press(getByText('رصيد الحساب'));
    expect(router.push).toHaveBeenCalledWith('/account-balance');

    await fireEvent.press(getByText('الفواتير'));
    expect(router.push).toHaveBeenCalledWith('/invoices');

    await fireEvent.press(getByText('اعدادات الحساب'));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('signs out to the guest home instead of staying on its skeleton', async () => {
    const logout = jest.fn().mockResolvedValue(undefined);
    mockUseAuthStore.mockReturnValue({
      user: { id: 'u1', email: 'test@example.com' },
      activeIdentity: mockIdentity,
      identities: [mockIdentity],
      token: 'jwt-token',
      refreshProfile: jest.fn(),
      logout,
    });
    const { findAllByText } = await render(<OfficeMoreScreen />);
    await findAllByText('تسجيل الخروج');

    // Confirm in the «تسجيل الخروج» sheet
    await act(() => mockLogoutSheetProps.onLogout());

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith('/(individual)/home'),
    );
    expect(logout).toHaveBeenCalled();
  });
});
