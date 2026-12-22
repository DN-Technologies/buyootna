import { fireEvent, render } from '@testing-library/react-native';

import StoryStudio from '../studio/StoryStudio';

jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@gorhom/bottom-sheet', () => ({}));
jest.mock('../studio/HighlightPickerSheet', () => ({ __esModule: true, default: () => null }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ activeIdentity: { id: 'co' } }),
}));
const mockShowAlert = jest.fn();
jest.mock('@/shared/utils/alert', () => ({
  showAlert: (...a: unknown[]) => mockShowAlert(...a),
}));
const mockRemove = jest.fn(() => Promise.resolve());
jest.mock('@/shared/api/stories.service', () => ({
  storiesService: { remove: (...a: unknown[]) => mockRemove(...(a as [])) },
}));
const mockInvalidate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));

const story = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  mediaType: 'IMAGE',
  mediaUrl: `${id}.jpg`,
  posterUrl: null,
  publishedAt: '2026-10-20T10:00:00.000Z',
  expiresAt: '2026-10-21T10:00:00.000Z',
  viewCount: 4,
  ...over,
});
const query = (data: unknown) => ({ data, refetch: jest.fn(), isRefetching: false });
const mockReorder = jest.fn();
jest.mock('@/features/reels/components/ReelsStudioSection', () => ({
  __esModule: true,
  default: () => null,
}));
const mockLive = query({ stories: [story('live1')] });
jest.mock('../hooks/useStoriesQueries', () => ({
  useMyStories: () => mockLive,
}));
jest.mock('../hooks/useStoryHighlights', () => ({
  useMyHighlights: () =>
    query({
      highlights: [
        { id: 'h1', title: 'مشاريعنا', coverUrl: null, stories: [] },
        { id: 'h2', title: 'عروض', coverUrl: null, stories: [] },
      ],
    }),
  useStoryArchive: () => ({
    stories: [story('s1'), story('s2')],
    refetch: jest.fn(),
    hasNextPage: false,
  }),
  useHighlightMutations: () => ({ reorder: { mutate: mockReorder } }),
}));

// Business Stories F3 «مجدولة»: the flag, the list and its sheets
let mockFlagOn = false;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: () => mockFlagOn,
}));
let mockScheduledItems: unknown[] = [];
const mockCancel = jest.fn();
jest.mock('@/features/business-stories/scheduling/useScheduledStories', () => ({
  useScheduledStories: (enabled: boolean) => ({
    query: { refetch: jest.fn() },
    items: enabled ? mockScheduledItems : [],
    reschedule: { mutate: jest.fn(), isPending: false },
    cancel: { mutate: mockCancel, isPending: false },
  }),
}));
// Business Stories E1 «الحملات»
let mockCampaigns: unknown[] = [];
jest.mock('@/features/business-stories/campaigns/useCampaigns', () => ({
  useCampaigns: (enabled: boolean) => ({
    data: enabled ? mockCampaigns : undefined,
    isSuccess: enabled,
    refetch: jest.fn(),
  }),
}));
// Business Stories F5 «المجموعات»
let mockCollections: unknown[] = [];
jest.mock('@/features/business-stories/collections/useCollections', () => ({
  useCollections: (enabled: boolean) => ({
    data: enabled ? mockCollections : undefined,
    isSuccess: enabled,
    refetch: jest.fn(),
  }),
}));
let mockSheetStory: { id: string } | null = null;
jest.mock('@/features/business-stories/scheduling/ScheduledStorySheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const Sheet = forwardRef((props: { story: { id: string } | null }, _ref: unknown) => {
    mockSheetStory = props.story;
    return null;
  });
  return { __esModule: true, default: Sheet };
});
jest.mock('@/features/business-stories/scheduling/ScheduleSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  return { __esModule: true, default: forwardRef((_p: unknown, _r: unknown) => null) };
});

describe('StoryStudio', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFlagOn = false;
    mockScheduledItems = [];
    mockCampaigns = [];
    mockSheetStory = null;
  });

  it('«الحملات» (E1): hidden with the flag off; with it on, its open campaigns and «حملة جديدة»', async () => {
    const campaign = (id: string, name: string, status: string) => ({
      id,
      name,
      status,
      description: null,
      audience: null,
      startsAt: null,
      endsAt: null,
      listings: [],
      storyCount: 1,
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    });
    mockCampaigns = [campaign('c1', 'عروض الشتاء', 'DRAFT'), campaign('c2', 'قديمة', 'ARCHIVED')];
    const off = await render(<StoryStudio />);
    expect(off.queryByText('الحملات')).toBeNull();
    await off.unmount();

    mockFlagOn = true;
    const screen = await render(<StoryStudio />);
    expect(screen.getByText('الحملات')).toBeTruthy();
    expect(screen.getByText('عروض الشتاء')).toBeTruthy();
    // An archived one isn't in the studio row
    expect(screen.queryByText('قديمة')).toBeNull();
    await fireEvent.press(screen.getByTestId('campaign-c1'));
    expect(mockPush).toHaveBeenCalledWith('/campaign/c1');
    await fireEvent.press(screen.getByTestId('studio-campaign-new'));
    expect(mockPush).toHaveBeenCalledWith('/campaign/new');
    await fireEvent.press(screen.getByTestId('studio-campaigns-all'));
    expect(mockPush).toHaveBeenCalledWith('/campaigns');
  });

  it('«المجموعات» (F5): hidden with the flag off; with it on, «مجموعة قصص» and the combined numbers', async () => {
    mockCollections = [
      {
        id: 'col1',
        title: 'شقق البحر',
        publishedAt: '2026-12-23T10:00:00.000Z',
        campaignId: null,
        views: 1200,
        interested: 4,
        inquiries: 1,
        viewings: 0,
        stories: [{}, {}, {}],
      },
    ];
    const off = await render(<StoryStudio />);
    expect(off.queryByText('المجموعات')).toBeNull();
    await off.unmount();

    mockFlagOn = true;
    const screen = await render(<StoryStudio />);
    expect(screen.getByText('المجموعات')).toBeTruthy();
    expect(screen.getByText('شقق البحر')).toBeTruthy();
    expect(screen.getByText('3 قصص · 1,200 مشاهدة · 4 مهتم')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('studio-collection-new'));
    expect(mockPush).toHaveBeenCalledWith('/stories/collection');
  });

  it('«مجدولة» (F3): hidden with the flag off or nothing waiting; listed with it on', async () => {
    mockScheduledItems = [
      {
        id: 'sch1',
        status: 'SCHEDULED',
        publishAt: new Date(Date.now() + 3 * 3600_000).toISOString(),
        mediaType: 'IMAGE',
        previewUrl: 'p.jpg',
        caption: null,
        failure: null,
      },
    ];
    const off = await render(<StoryStudio />);
    expect(off.queryByText('مجدولة')).toBeNull();
    await off.unmount();

    mockFlagOn = true;
    const screen = await render(<StoryStudio />);
    expect(screen.getByText('مجدولة')).toBeTruthy();
    expect(screen.getByText('بعد 3 س')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('studio-scheduled-sch1'));
    expect(mockSheetStory).toMatchObject({ id: 'sch1' });
  });

  // Owner: delete a live story from the studio, without opening it
  it('a live story is deleted from its card after «حذف القصة؟»', async () => {
    const screen = await render(<StoryStudio />);
    await fireEvent.press(screen.getByTestId('studio-live-delete-live1'));
    expect(mockShowAlert).toHaveBeenCalledWith(
      'حذف القصة؟',
      expect.any(String),
      expect.any(Array),
    );
    const buttons = mockShowAlert.mock.calls[0][2] as {
      text: string;
      onPress?: () => Promise<void>;
    }[];
    await buttons.find((b) => b.text === 'حذف')!.onPress!();
    expect(mockRemove).toHaveBeenCalledWith('live1');
    expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['stories'] });
    expect(mockLive.refetch).toHaveBeenCalled();
  });

  it('«قصة جديدة» opens the composer; an archived story opens in the viewer', async () => {
    const screen = await render(<StoryStudio />);
    await fireEvent.press(screen.getByTestId('studio-new-story'));
    expect(mockPush).toHaveBeenCalledWith('/stories/new');
    await fireEvent.press(screen.getByTestId('studio-archive-s2'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/stories/[authorId]',
      params: { authorId: 'co', source: 'archive', storyId: 's2' },
    });
  });

  it('«تحديد» picks archive stories in order and offers to add them', async () => {
    const screen = await render(<StoryStudio />);
    expect(screen.queryByTestId('studio-add-to-highlight')).toBeNull();
    await fireEvent.press(screen.getByTestId('studio-select'));
    await fireEvent.press(screen.getByTestId('studio-archive-s2'));
    await fireEvent.press(screen.getByTestId('studio-archive-s1'));
    expect(mockPush).not.toHaveBeenCalled();
    expect(screen.getByTestId('studio-add-to-highlight')).toHaveTextContent(
      'إضافة إلى المميزة (2)',
    );
  });

  it('«ترتيب» moves highlights with the arrows and saves on «تم»', async () => {
    const screen = await render(<StoryStudio />);
    await fireEvent.press(screen.getByTestId('studio-reorder'));
    expect(screen.queryByTestId('studio-new-highlight')).toBeNull();
    await fireEvent.press(screen.getByTestId('studio-move-h2-earlier'));
    await fireEvent.press(screen.getByTestId('studio-reorder'));
    expect(mockReorder).toHaveBeenCalledWith(['h2', 'h1']);
  });

  it('«تم» without a change saves nothing', async () => {
    const screen = await render(<StoryStudio />);
    await fireEvent.press(screen.getByTestId('studio-reorder'));
    await fireEvent.press(screen.getByTestId('studio-reorder'));
    expect(mockReorder).not.toHaveBeenCalled();
  });
});
