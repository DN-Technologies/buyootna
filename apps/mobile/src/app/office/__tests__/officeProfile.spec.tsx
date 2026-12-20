import { act, cleanup, fireEvent, render } from '@testing-library/react-native';

import OfficeProfileScreen from '@/app/office/[id]';
import { useOfficeDetails } from '@/shared/hooks/providers/useOfficeDetails';
import { useOfficeReport } from '@/shared/hooks/providers/useOfficeReport';
import { useOfficeReviews } from '@/shared/hooks/providers/useOfficeReviews';
import { useAuthStore } from '@/shared/store/useAuthStore';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockCanGoBack = true;
const mockResetToIdentityHome = jest.fn();
jest.mock('@/shared/navigation/getIdentityHomeRoute', () => ({
  ...jest.requireActual('@/shared/navigation/getIdentityHomeRoute'),
  resetToIdentityHome: (...args: unknown[]) => mockResetToIdentityHome(...args),
}));
// Business Stories D1 «شارك تفضيلاتي»: its own spec (preferences.spec)
jest.mock('@/features/business-stories/preferences/useSharePreferences', () => ({
  useSharePreferences: () => ({ options: [], sheet: null }),
}));
jest.mock('@/features/reels/components/ProfileReels', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    back: mockBack,
    canGoBack: () => mockCanGoBack,
    replace: jest.fn(),
    push: mockPush,
  })),
  useLocalSearchParams: jest.fn(() => ({ id: 'off-1' })),
}));

jest.mock('@gorhom/bottom-sheet', () => ({
  BottomSheetModal: 'BottomSheetModal',
}));

// The reviews' «إبلاغ» sheet, like the screen's other sheets, isn't rendered
jest.mock('@/shared/hooks/useReviewReport', () => ({
  useReviewReport: () => ({ reportReview: jest.fn(), reportSheet: null }),
}));

// The sign-in sheet a guest gets: records being opened
const mockAuthPresent = jest.fn();
jest.mock('@/shared/components/auth/AuthGuardSheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  return forwardRef(function MockAuthGuardSheet(_p: unknown, ref: unknown) {
    useImperativeHandle(ref, () => ({ present: mockAuthPresent }));
    return null;
  });
});

jest.mock('@/shared/components/office/OfficeModals', () => {
  return function MockOfficeModals() {
    return null;
  };
});

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 })),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

// The listing cards read favourites; no server in this spec
jest.mock('@/shared/hooks/properties/useFavorites', () => ({
  useFavorites: () => ({ favoritedIds: [], toggleFavorite: jest.fn() }),
}));

jest.mock('@/shared/hooks/providers/useOfficeDetails', () => ({
  useOfficeDetails: jest.fn(),
}));

jest.mock('@/shared/hooks/providers/useOfficeReviews', () => ({
  useOfficeReviews: jest.fn(),
}));

jest.mock('@/shared/hooks/providers/useOfficeReport', () => ({
  useOfficeReport: jest.fn(),
}));

const mockUseOfficeDetails = useOfficeDetails as jest.Mock;
// The highlights row has its own spec
// The highlights row has its own spec; here, where it sits
jest.mock('@/features/stories/components/ProfileHighlights', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: ({ authorId }: { authorId?: string }) => (
      <Text>{`highlights-of-${authorId}`}</Text>
    ),
  };
});
// The story ring has its own spec (useProviderStoryRing)
// Blocking has its own spec (useBlocks); here, what the menu offers
const mockAskToBlock = jest.fn();
const mockAskToUnblock = jest.fn();
let mockBlocked: boolean | null = false;
jest.mock('@/shared/hooks/blocks/useBlocks', () => ({
  useBlockStatus: () => mockBlocked,
  useBlockFlow: () => ({
    askToBlock: mockAskToBlock,
    askToUnblock: mockAskToUnblock,
  }),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
// QA: «مشاركة الملف الشخصي» did nothing
jest.mock('@/shared/utils/helpers/shareProfile', () => ({
  shareProfile: jest.fn(),
}));
// The ⋮ menu (drawn like the story's): tap an option by its label; its
// action runs once the menu has closed
const pickOption = async (
  screen: { getByText: (text: string) => unknown },
  label: string,
) => {
  await fireEvent.press(screen.getByText(label) as never);
  await act(() => new Promise((resolve) => setTimeout(resolve, 450)));
};
let mockStoryRing: { hasUnseen: boolean; onPress: jest.Mock } | null = null;
const mockStoryRingFor = jest.fn();
jest.mock('@/features/stories/hooks/useProviderStoryRing', () => ({
  useProviderStoryRing: (id: string | undefined) => {
    mockStoryRingFor(id);
    return mockStoryRing;
  },
}));

const mockUseOfficeReviews = useOfficeReviews as jest.Mock;
const mockUseOfficeReport = useOfficeReport as jest.Mock;

describe('OfficeProfileScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStoryRing = null;
    mockBlocked = false;

    mockUseOfficeReport.mockReturnValue({
      reportSheetRef: { current: null },
      handleOpenReport: jest.fn(),
      handleSubmitReport: jest.fn(),
    });

    mockUseOfficeReviews.mockReturnValue({
      reviewSummary: {
        averageRating: 4.7,
        totalRatingsCount: 10,
        ratingBreakdown: [],
      },
      reviews: [],
      displayedReviews: [],
      visibleReviewsCount: 3,
      reviewSort: 'all',
      setReviewSort: jest.fn(),
      handleShowMoreReviews: jest.fn(),
      handleAddReview: jest.fn(),
      handleToggleLike: jest.fn(),
      handleToggleDislike: jest.fn(),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders loading skeleton when office details are loading', async () => {
    mockUseOfficeDetails.mockReturnValue({
      office: null,
      isLoading: true,
      services: [],
      properties: [],
      workingHours: undefined,
      targetUserId: '',
    });

    const { queryByText } = await render(<OfficeProfileScreen />);
    expect(queryByText('لم يتم العثور على المكتب')).toBeNull();
  });

  it('renders not found state when office is null and not loading', async () => {
    mockUseOfficeDetails.mockReturnValue({
      office: null,
      isLoading: false,
      isError: false,
      services: [],
      properties: [],
      workingHours: undefined,
      targetUserId: '',
    });

    const { getByText } = await render(<OfficeProfileScreen />);
    expect(getByText('لم يتم العثور على المكتب')).toBeTruthy();
  });

  it('renders error state when isError is true', async () => {
    mockUseOfficeDetails.mockReturnValue({
      office: null,
      isLoading: false,
      isError: true,
      services: [],
      properties: [],
      workingHours: undefined,
      targetUserId: '',
    });

    const { getByText } = await render(<OfficeProfileScreen />);
    expect(getByText('تعذر تحميل بيانات المكتب')).toBeTruthy();
  });

  it('renders office details and allows switching between tabs', async () => {
    const mockOffice = {
      id: 'off-1',
      name: 'مكتب الرواد العقاري',
      bio: 'خدمات عقارية متكاملة',
      logoUrl: 'https://example.com/logo.png',
      rating: 4.7,
      reviewsCount: 10,
      servicesCount: 1,
      listingsCount: 1,
      licenseNumber: 'LIC-9988',
      services: [{ id: 's-1', title: 'تسويق عقاري' }],
      properties: [
        {
          id: 'p-1',
          title: 'فيلا فاخرة للبيع',
          price: 150000,
          currency: 'KWD',
          images: [],
        },
      ],
      workingHours: [{ day: 'الأحد', hours: '9am - 5pm' }],
      userId: 'user-off-1',
    };

    mockUseOfficeDetails.mockReturnValue({
      office: mockOffice,
      isLoading: false,
      isError: false,
      services: mockOffice.services,
      properties: mockOffice.properties,
      workingHours: mockOffice.workingHours,
      targetUserId: 'user-off-1',
    });

    const { getByText, getAllByText, findByText } = await render(
      <OfficeProfileScreen />,
    );

    expect(getByText('مكتب الرواد العقاري')).toBeTruthy();
    expect(getByText('عن المكتب')).toBeTruthy();
    expect(getAllByText('الخدمات').length).toBe(2);
    expect(getAllByText('الاعلانات').length).toBe(2);

    // Default tab is About - shows working hours and reviews
    expect(getByText('التقييمات')).toBeTruthy();

    // Switch to Services tab
    const servicesTab = getAllByText('الخدمات')[1];
    fireEvent.press(servicesTab);
    expect(await findByText('تسويق عقاري')).toBeTruthy();

    // Switch to Listings tab (index 1 is in the tab switcher)
    const listingsTab = getAllByText('الاعلانات')[1];
    fireEvent.press(listingsTab);
    expect(await findByText('150,000')).toBeTruthy();
  });

  describe('Figma office profile', () => {
    const office = (overrides: Record<string, unknown> = {}) => ({
      id: 'off-1',
      name: 'مكتب الرواد العقاري',
      rating: 4.7,
      reviewsCount: 10,
      servicesCount: 1,
      listingsCount: 3,
      licenseNumber: 'LIC-9988',
      services: [{ id: 's-1', title: 'البحث عن عقار للايجار', description: 'وصف' }],
      properties: [],
      userId: 'user-off-1',
      ...overrides,
    });
    const mockOffice = (data: ReturnType<typeof office>) =>
      mockUseOfficeDetails.mockReturnValue({
        office: data,
        isLoading: false,
        isError: false,
        services: data.services,
        properties: data.properties,
        workingHours: [],
        targetUserId: 'user-off-1',
      });

    it('shows اتصال beside ابدأ المحادثة when the office has a number', async () => {
      mockOffice(office({ phone: '99990000' }));
      const { getByTestId } = await render(<OfficeProfileScreen />);

      expect(getByTestId('office-start-chat')).toBeTruthy();
      expect(getByTestId('office-call')).toBeTruthy();
    });

    // Figma note: no number (or a hidden one) leaves only the chat button
    it('shows only ابدأ المحادثة without a number', async () => {
      mockOffice(office({ phone: null }));
      const { getByTestId, queryByTestId, queryByText } = await render(
        <OfficeProfileScreen />,
      );

      expect(getByTestId('office-start-chat')).toBeTruthy();
      expect(queryByTestId('office-call')).toBeNull();
      expect(queryByText('طلب عرض سعر')).toBeNull();
    });

    it('lists the ads as one card per governorate that opens its ads', async () => {
      mockPush.mockClear();
      const ad = (id: string, governorateId: string, categoryLabel: string) => ({
        id,
        images: [],
        price: 1000,
        companyName: 'مكتب',
        isFeatured: false,
        type: 'سكني',
        categoryLabel,
        area: 300,
        beds: 3,
        baths: 2,
        location: 'x',
        createdAt: '2026-10-01T00:00:00.000Z',
        listingType: 'SALE',
        governorateId,
      });
      mockOffice(
        office({
          properties: [
            ad('p1', 'hawally', 'شقة'),
            ad('p2', 'capital', 'بيت'),
            ad('p3', 'capital', 'أرض'),
          ],
        }),
      );
      const { getAllByText, getByTestId, getByText } = await render(
        <OfficeProfileScreen />,
      );

      await fireEvent.press(getAllByText('الاعلانات')[1]);

      expect(getByText('محافظة العاصمة')).toBeTruthy();
      expect(getByText('محافظة حولي')).toBeTruthy();
      expect(getByText('2 عقارات')).toBeTruthy();

      await fireEvent.press(getByTestId('office-governorate-capital'));
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/office/governorate',
        params: { officeId: 'off-1', governorateId: 'capital' },
      });
    });

    it('puts the round icon on each service card', async () => {
      mockOffice(office());
      const { getAllByText, getByTestId } = await render(<OfficeProfileScreen />);

      await fireEvent.press(getAllByText('الخدمات')[1]);

      expect(getByTestId('office-service-s-1')).toBeTruthy();
    });
  });

  describe('story ring on the logo', () => {
    beforeEach(() => {
      mockUseOfficeDetails.mockReturnValue({
        office: { id: 'off-ident-1', name: 'مكتب الرواد العقاري', userId: 'user-off-1', services: [], properties: [] },
        isLoading: false,
        isError: false,
        services: [],
        properties: [],
        workingHours: [],
        targetUserId: 'user-off-1',
      });
    });

    it('asks for the profile\'s stories by its identity id', async () => {
      await render(<OfficeProfileScreen />);
      expect(mockStoryRingFor).toHaveBeenLastCalledWith('off-ident-1');
    });

    it('without stories the logo is a plain, inert badge', async () => {
      const screen = await render(<OfficeProfileScreen />);
      const logo = screen.getByTestId('profile-logo');
      expect(logo.props.accessibilityState).toMatchObject({ disabled: true, selected: false });
    });

    it('with unseen stories it has a gold ring and opens them', async () => {
      mockStoryRing = { hasUnseen: true, onPress: jest.fn() };
      const screen = await render(<OfficeProfileScreen />);
      const logo = screen.getByTestId('profile-logo');
      expect(logo.props.accessibilityState).toMatchObject({ disabled: false, selected: true });
      await fireEvent.press(logo);
      expect(mockStoryRing.onPress).toHaveBeenCalled();
    });

    it('once all are seen the ring is grey', async () => {
      mockStoryRing = { hasUnseen: false, onPress: jest.fn() };
      const screen = await render(<OfficeProfileScreen />);
      expect(screen.getByTestId('profile-logo').props.accessibilityState).toMatchObject({
        disabled: false,
        selected: false,
      });
    });
  });

  // Owner (2026-12-20): only the one across from «التقييمات»
  it('shows «الترتيب حسب» once, across from «التقييمات»', async () => {
    const screen = await render(<OfficeProfileScreen />);
    expect(screen.getAllByText('الترتيب حسب')).toHaveLength(1);
    expect(screen.getByTestId('reviews-sort')).toBeTruthy();
  });

  // QA: a guest tapping «شارك برأيك» got no sign-in prompt
  describe('«شارك برأيك»', () => {
    beforeEach(() => {
      mockUseOfficeDetails.mockReturnValue({
        office: { id: 'off-ident-1', name: 'مكتب الرواد العقاري', userId: 'user-off-1', services: [], properties: [] },
        isLoading: false,
        isError: false,
        services: [],
        properties: [],
        workingHours: [],
        targetUserId: 'user-off-1',
      });
    });
    afterEach(() => useAuthStore.setState({ token: null }));

    it('asks a guest to sign in', async () => {
      useAuthStore.setState({ token: null });
      const screen = await render(<OfficeProfileScreen />);
      fireEvent.press(screen.getByText('شارك برأيك'));
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('a signed-in user goes straight to the review', async () => {
      useAuthStore.setState({ token: 't' });
      const screen = await render(<OfficeProfileScreen />);
      fireEvent.press(screen.getByText('شارك برأيك'));
      expect(mockAuthPresent).not.toHaveBeenCalled();
    });
  });

  describe('blocking from the profile menu', () => {
    beforeEach(() => {
      useAuthStore.setState({ token: 't' });
      mockUseOfficeDetails.mockReturnValue({
        office: { id: 'off-ident-1', name: 'مكتب الرواد العقاري', userId: 'user-off-1', services: [], properties: [] },
        isLoading: false,
        isError: false,
        services: [],
        properties: [],
        workingHours: [],
        targetUserId: 'user-off-1',
      });
    });

    afterEach(() => useAuthStore.setState({ token: null }));

    // QA: a guest got no sign-in prompt for حظر / إبلاغ
    it('asks a guest to sign in instead of blocking', async () => {
      useAuthStore.setState({ token: null });
      const screen = await render(<OfficeProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'حظر المكتب');
      expect(mockAskToBlock).not.toHaveBeenCalled();
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('asks a guest to sign in instead of reporting', async () => {
      useAuthStore.setState({ token: null });
      const handleOpenReport = jest.fn();
      mockUseOfficeReport.mockReturnValue({
        reportSheetRef: { current: null },
        handleOpenReport,
        handleSubmitReport: jest.fn(),
      });
      const screen = await render(<OfficeProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'إبلاغ عن المكتب');
      expect(handleOpenReport).not.toHaveBeenCalled();
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('«مشاركة الملف الشخصي» opens the share sheet with its name, for anyone', async () => {
      useAuthStore.setState({ token: null });
      const { shareProfile } = jest.requireMock<{ shareProfile: jest.Mock }>(
        '@/shared/utils/helpers/shareProfile',
      );
      shareProfile.mockClear();
      const screen = await render(<OfficeProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'مشاركة الملف الشخصي');
      // Its own page's link needs which profile it is, not just the name
      expect(shareProfile).toHaveBeenCalledWith({
        id: expect.stringMatching(/.+/),
        type: 'OFFICE',
        name: expect.stringMatching(/.+/),
      });
    });

    it('offers «حظر المكتب», which asks to block the account and its profile', async () => {
      const screen = await render(<OfficeProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'حظر المكتب');
      expect(mockAskToBlock).toHaveBeenCalledWith(
        { userId: 'user-off-1', identityId: 'off-ident-1' },
        expect.any(String),
        expect.any(Function),
      );
      // QA: once blocked, the office's profile closes
      mockBack.mockClear();
      mockAskToBlock.mock.calls[0][2]();
      expect(mockBack).toHaveBeenCalledTimes(1);
    });

    // QA (High): opened with nothing behind it («عرض الخدمة» used to replace
    // the office's tabs), back did nothing and trapped the user
    it('back goes back, or home when nothing is behind the profile', async () => {
      mockBack.mockClear();
      mockResetToIdentityHome.mockClear();
      const screen = await render(<OfficeProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-back'));
      expect(mockBack).toHaveBeenCalledTimes(1);

      mockCanGoBack = false;
      try {
        await fireEvent.press(screen.getByTestId('profile-back'));
        expect(mockBack).toHaveBeenCalledTimes(1);
        expect(mockResetToIdentityHome).toHaveBeenCalledTimes(1);
      } finally {
        mockCanGoBack = true;
      }
    });

    it('a blocked office offers no chat or call', async () => {
      mockBlocked = true;
      const screen = await render(<OfficeProfileScreen />);
      expect(screen.queryByTestId('office-start-chat')).toBeNull();
      expect(screen.queryByTestId('office-call')).toBeNull();
    });

    it('once blocked, offers «إلغاء حظر المكتب» instead', async () => {
      mockBlocked = true;
      const screen = await render(<OfficeProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      expect(screen.getByText('إلغاء حظر المكتب')).toBeTruthy();
      expect(screen.queryByText('حظر المكتب')).toBeNull();
      await pickOption(screen, 'إلغاء حظر المكتب');
      expect(mockAskToUnblock).toHaveBeenCalledWith('user-off-1', expect.any(String));
    });
  });

  // Owner: المميزة inside the header card, under the rating and bio,
  // above the numbers
  it('shows the highlights inside the header card, above its numbers', async () => {
    mockUseOfficeDetails.mockReturnValue({
      office: {
        id: 'off-1', name: 'مكتب الرواد العقاري', bio: 'خدمات عقارية متكاملة',
        rating: 0, reviewsCount: 0, servicesCount: 1, listingsCount: 1, userId: 'user-off-1',
      },
      isLoading: false,
      isError: false,
      services: [],
      properties: [],
      workingHours: [],
      targetUserId: 'user-off-1',
    });
    const screen = await render(<OfficeProfileScreen />);
    const tree = JSON.stringify(screen.toJSON());
    const at = tree.indexOf('highlights-of-off-1');
    expect(at).toBeGreaterThan(tree.indexOf('خدمات عقارية متكاملة'));
    expect(at).toBeLessThan(tree.indexOf('الاعلانات'));
    expect(screen.getByText('لا توجد تقييمات بعد')).toBeTruthy();
  });
});
