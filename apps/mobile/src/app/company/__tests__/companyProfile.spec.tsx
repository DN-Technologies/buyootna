import { act, cleanup, fireEvent, render } from '@testing-library/react-native';

import CompanyProfileScreen from '@/app/company/[id]';
import { useCompanyDetails } from '@/shared/hooks/providers/useCompanyDetails';
import { useCompanyReport } from '@/shared/hooks/providers/useCompanyReport';
import { useCompanyReviews } from '@/shared/hooks/providers/useCompanyReviews';
import { useAuthStore } from '@/shared/store/useAuthStore';

// Business Stories D1 «شارك تفضيلاتي»: its own spec (preferences.spec)
jest.mock('@/features/business-stories/preferences/useSharePreferences', () => ({
  useSharePreferences: () => ({ options: [], sheet: null }),
}));
jest.mock('@/features/reels/components/ProfileReels', () => ({
  __esModule: true,
  default: () => null,
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    back: mockBack,
    canGoBack: () => true,
    replace: jest.fn(),
    push: jest.fn(),
  })),
  useLocalSearchParams: jest.fn(() => ({ id: 'comp-1' })),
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

// The sheets aren't rendered: what the quote sheet is opened with is kept
let mockModalsProps: { quotePreselect?: { serviceId: string } | null } = {};
jest.mock('@/shared/components/company/CompanyModals', () => {
  return function MockCompanyModals(props: typeof mockModalsProps) {
    mockModalsProps = props;
    return null;
  };
});

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 })),
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@/shared/hooks/providers/useCompanyDetails', () => ({
  useCompanyDetails: jest.fn(),
}));

jest.mock('@/shared/hooks/providers/useCompanyReviews', () => ({
  useCompanyReviews: jest.fn(),
}));

jest.mock('@/shared/hooks/providers/useCompanyReport', () => ({
  useCompanyReport: jest.fn(),
}));

const mockUseCompanyDetails = useCompanyDetails as jest.Mock;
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

const mockUseCompanyReviews = useCompanyReviews as jest.Mock;
const mockUseCompanyReport = useCompanyReport as jest.Mock;

describe('CompanyProfileScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStoryRing = null;
    mockBlocked = false;

    mockUseCompanyReport.mockReturnValue({
      reportSheetRef: { current: null },
      handleOpenReport: jest.fn(),
      handleSubmitReport: jest.fn(),
    });

    mockUseCompanyReviews.mockReturnValue({
      reviewSummary: {
        averageRating: 4.8,
        totalRatingsCount: 12,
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

  it('renders loading skeleton when company details are loading', async () => {
    mockUseCompanyDetails.mockReturnValue({
      company: null,
      isLoading: true,
      services: [],
      projects: [],
      targetUserId: '',
    });

    const { queryByText } = await render(<CompanyProfileScreen />);
    expect(queryByText('لم يتم العثور على الشركة')).toBeNull();
  });

  it('renders not found state when company is null and not loading', async () => {
    mockUseCompanyDetails.mockReturnValue({
      company: null,
      isLoading: false,
      services: [],
      projects: [],
      targetUserId: '',
    });

    const { getByText } = await render(<CompanyProfileScreen />);
    expect(getByText('لم يتم العثور على الشركة')).toBeTruthy();
  });

  it('renders company details and allows switching between tabs', async () => {
    const mockCompany = {
      id: 'comp-1',
      name: 'شركة البناء الحديث',
      bio: 'أفضل خدمات المقاولات',
      logoUrl: 'https://example.com/logo.png',
      rating: 4.8,
      reviewsCount: 15,
      servicesCount: 1,
      projectsCount: 1,
      services: [{ id: 's-1', title: 'تشطيبات وديكور' }],
      projects: [{ id: 'p-1', title: 'فيلا الرياض', images: [] }],
      userId: 'user-1',
    };

    mockUseCompanyDetails.mockReturnValue({
      company: mockCompany,
      isLoading: false,
      services: mockCompany.services,
      projects: mockCompany.projects,
      targetUserId: 'user-1',
    });

    const { getByText, getAllByText, findByText } = await render(
      <CompanyProfileScreen />,
    );

    expect(getByText('شركة البناء الحديث')).toBeTruthy();
    expect(getByText('عن الشركة')).toBeTruthy();
    expect(getAllByText('الخدمات').length).toBe(2);
    expect(getByText('المعرض')).toBeTruthy();

    // Default tab is About - shows working hours or reviews
    expect(getByText('التقييمات')).toBeTruthy();

    // Switch to Services tab (index 1 is the tab switcher button)
    const servicesTab = getAllByText('الخدمات')[1];
    fireEvent.press(servicesTab);
    expect(await findByText('تشطيبات وديكور')).toBeTruthy();

    // Switch to Gallery tab
    fireEvent.press(getByText('المعرض'));
    expect(await findByText('فيلا الرياض')).toBeTruthy();
  });

  describe('story ring on the logo', () => {
    beforeEach(() => {
      mockUseCompanyDetails.mockReturnValue({
        company: { id: 'comp-ident-1', name: 'شركة البناء الحديث', userId: 'user-1', services: [], projects: [] },
        isLoading: false,
        services: [],
        projects: [],
        targetUserId: 'user-1',
      });
    });

    it('asks for the profile\'s stories by its identity id', async () => {
      await render(<CompanyProfileScreen />);
      expect(mockStoryRingFor).toHaveBeenLastCalledWith('comp-ident-1');
    });

    it('without stories the logo is a plain, inert badge', async () => {
      const screen = await render(<CompanyProfileScreen />);
      const logo = screen.getByTestId('profile-logo');
      expect(logo.props.accessibilityState).toMatchObject({ disabled: true, selected: false });
    });

    it('with unseen stories it has a gold ring and opens them', async () => {
      mockStoryRing = { hasUnseen: true, onPress: jest.fn() };
      const screen = await render(<CompanyProfileScreen />);
      const logo = screen.getByTestId('profile-logo');
      expect(logo.props.accessibilityState).toMatchObject({ disabled: false, selected: true });
      await fireEvent.press(logo);
      expect(mockStoryRing.onPress).toHaveBeenCalled();
    });

    it('once all are seen the ring is grey', async () => {
      mockStoryRing = { hasUnseen: false, onPress: jest.fn() };
      const screen = await render(<CompanyProfileScreen />);
      expect(screen.getByTestId('profile-logo').props.accessibilityState).toMatchObject({
        disabled: false,
        selected: false,
      });
    });
  });

  // Owner (2026-12-20): only the one across from «التقييمات»
  it('shows «الترتيب حسب» once, across from «التقييمات»', async () => {
    const screen = await render(<CompanyProfileScreen />);
    expect(screen.getAllByText('الترتيب حسب')).toHaveLength(1);
    expect(screen.getByTestId('reviews-sort')).toBeTruthy();
  });

  // QA: a guest tapping «شارك برأيك» got no sign-in prompt
  describe('«شارك برأيك»', () => {
    beforeEach(() => {
      mockUseCompanyDetails.mockReturnValue({
        company: { id: 'comp-1', name: 'شركة البناء الحديث', userId: 'user-1' },
        isLoading: false,
        services: [],
        projects: [],
        targetUserId: 'user-1',
      });
    });
    afterEach(() => useAuthStore.setState({ token: null }));

    it('asks a guest to sign in', async () => {
      useAuthStore.setState({ token: null });
      const screen = await render(<CompanyProfileScreen />);
      fireEvent.press(screen.getByText('شارك برأيك'));
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('a signed-in user goes straight to the review', async () => {
      useAuthStore.setState({ token: 't' });
      const screen = await render(<CompanyProfileScreen />);
      fireEvent.press(screen.getByText('شارك برأيك'));
      expect(mockAuthPresent).not.toHaveBeenCalled();
    });
  });

  // QA: «طلب عرض سعر» opened the quote sheet for a guest
  describe('requesting a quote', () => {
    beforeEach(() => {
      mockUseCompanyDetails.mockReturnValue({
        company: { id: 'comp-ident-1', name: 'شركة البناء الحديث', userId: 'user-1', services: [], projects: [] },
        isLoading: false,
        services: [],
        projects: [],
        targetUserId: 'user-1',
      });
    });
    afterEach(() => useAuthStore.setState({ token: null }));

    it('asks a guest to sign in instead of opening the quote sheet', async () => {
      useAuthStore.setState({ token: null });
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByText('طلب عرض سعر'));
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('a signed-in user goes straight to the quote sheet', async () => {
      useAuthStore.setState({ token: 't' });
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByText('طلب عرض سعر'));
      expect(mockAuthPresent).not.toHaveBeenCalled();
    });
  });

  // Owner: a tap on a service opens «طلب عرض سعر» with it chosen
  describe('a service card', () => {
    const company = {
      id: 'comp-ident-1',
      name: 'شركة أركان',
      userId: 'user-1',
      services: [],
      projects: [],
    };
    const services = [
      { id: 'svc-1', title: 'مخطط معماري', description: 'خدمات مخطط معماري' },
      { id: 'svc-2', title: 'تصميم الواجهات', description: 'خدمات تصميم الواجهات' },
    ];
    const openServices = async (over: Record<string, unknown> = {}) => {
      mockUseCompanyDetails.mockReturnValue({
        company: { ...company, ...over },
        isLoading: false,
        services,
        projects: [],
        targetUserId: 'user-1',
      });
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getAllByText('الخدمات')[1]);
      return screen;
    };
    afterEach(() => {
      useAuthStore.setState({ token: null, user: null });
      mockModalsProps = {};
    });

    it('opens the quote sheet on that service', async () => {
      useAuthStore.setState({ token: 't' });
      const screen = await openServices();
      expect(screen.getAllByText('اطلب عرض سعر')).toHaveLength(2);
      await fireEvent.press(screen.getByTestId('company-service-svc-2'));
      expect(mockAuthPresent).not.toHaveBeenCalled();
      expect(mockModalsProps.quotePreselect?.serviceId).toBe('svc-2');
    });

    it('«طلب عرض سعر» below still opens it with nothing chosen', async () => {
      useAuthStore.setState({ token: 't' });
      const screen = await openServices();
      await fireEvent.press(screen.getByTestId('company-service-svc-1'));
      await fireEvent.press(screen.getByText('طلب عرض سعر'));
      expect(mockModalsProps.quotePreselect).toBeNull();
    });

    it('asks a guest to sign in first', async () => {
      useAuthStore.setState({ token: null });
      const screen = await openServices();
      await fireEvent.press(screen.getByTestId('company-service-svc-1'));
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
      expect(mockModalsProps.quotePreselect ?? null).toBeNull();
    });

    it("can't be tapped on the account's own company", async () => {
      useAuthStore.setState({
        token: 't',
        user: { id: 'user-1' } as never,
      });
      const screen = await openServices();
      expect(screen.queryByTestId('company-service-svc-1')).toBeNull();
      expect(screen.getByText('مخطط معماري')).toBeTruthy();
    });

    it("can't be tapped when the company takes no requests", async () => {
      useAuthStore.setState({ token: 't' });
      const screen = await openServices({ acceptsRequests: false });
      expect(screen.queryByTestId('company-service-svc-1')).toBeNull();
      expect(screen.queryByText('اطلب عرض سعر')).toBeNull();
    });
  });

  describe('blocking from the profile menu', () => {
    beforeEach(() => {
      useAuthStore.setState({ token: 't' });
      mockUseCompanyDetails.mockReturnValue({
        company: { id: 'comp-ident-1', name: 'شركة البناء الحديث', userId: 'user-1', services: [], projects: [] },
        isLoading: false,
        services: [],
        projects: [],
        targetUserId: 'user-1',
      });
    });

    afterEach(() => useAuthStore.setState({ token: null }));

    // QA: a guest got no sign-in prompt for حظر / إبلاغ
    it('asks a guest to sign in instead of blocking', async () => {
      useAuthStore.setState({ token: null });
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'حظر الشركة');
      expect(mockAskToBlock).not.toHaveBeenCalled();
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('asks a guest to sign in instead of reporting', async () => {
      useAuthStore.setState({ token: null });
      const handleOpenReport = jest.fn();
      mockUseCompanyReport.mockReturnValue({
        reportSheetRef: { current: null },
        handleOpenReport,
        handleSubmitReport: jest.fn(),
      });
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'إبلاغ عن الشركة');
      expect(handleOpenReport).not.toHaveBeenCalled();
      expect(mockAuthPresent).toHaveBeenCalledTimes(1);
    });

    it('«مشاركة الملف الشخصي» opens the share sheet with its name, for anyone', async () => {
      useAuthStore.setState({ token: null });
      const { shareProfile } = jest.requireMock<{ shareProfile: jest.Mock }>(
        '@/shared/utils/helpers/shareProfile',
      );
      shareProfile.mockClear();
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'مشاركة الملف الشخصي');
      // Its own page's link needs which profile it is, not just the name
      expect(shareProfile).toHaveBeenCalledWith({
        id: expect.stringMatching(/.+/),
        type: 'COMPANY',
        name: expect.stringMatching(/.+/),
      });
    });

    it('offers «حظر الشركة», which asks to block the account and its profile', async () => {
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      await pickOption(screen, 'حظر الشركة');
      expect(mockAskToBlock).toHaveBeenCalledWith(
        { userId: 'user-1', identityId: 'comp-ident-1' },
        expect.any(String),
        expect.any(Function),
      );
      // QA: once blocked, the company's profile closes
      mockBack.mockClear();
      mockAskToBlock.mock.calls[0][2]();
      expect(mockBack).toHaveBeenCalledTimes(1);
    });

    it('a blocked company can not be sent a request', async () => {
      mockBlocked = true;
      const screen = await render(<CompanyProfileScreen />);
      expect(screen.queryByTestId('company-request-quote')).toBeNull();
    });

    it('once blocked, offers «إلغاء حظر الشركة» instead', async () => {
      mockBlocked = true;
      const screen = await render(<CompanyProfileScreen />);
      await fireEvent.press(screen.getByTestId('profile-options'));
      expect(screen.getByText('إلغاء حظر الشركة')).toBeTruthy();
      expect(screen.queryByText('حظر الشركة')).toBeNull();
      await pickOption(screen, 'إلغاء حظر الشركة');
      expect(mockAskToUnblock).toHaveBeenCalledWith('user-1', expect.any(String));
    });
  });

  // Owner: المميزة inside the header card, under the rating and bio,
  // above the numbers
  it('shows the highlights inside the header card, above its numbers', async () => {
    mockUseCompanyDetails.mockReturnValue({
      company: {
        id: 'comp-1', name: 'شركة البناء الحديث', bio: 'أفضل خدمات المقاولات',
        rating: 0, reviewsCount: 0, servicesCount: 1, projectsCount: 1, userId: 'user-1',
      },
      isLoading: false,
      services: [],
      projects: [],
      targetUserId: 'user-1',
    });
    const screen = await render(<CompanyProfileScreen />);
    const tree = JSON.stringify(screen.toJSON());
    const at = tree.indexOf('highlights-of-comp-1');
    expect(at).toBeGreaterThan(tree.indexOf('أفضل خدمات المقاولات'));
    expect(at).toBeLessThan(tree.indexOf('الأعمال'));
    expect(screen.getByText('لا توجد تقييمات بعد')).toBeTruthy();
  });
});
