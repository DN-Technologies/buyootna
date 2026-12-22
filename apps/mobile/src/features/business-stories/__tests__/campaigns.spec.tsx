import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { showAlert } from '@/shared/utils/alert';

import { datesLabel, endOfDay, kuwaitDayOf, startOfDay } from '../campaigns/campaign';
import CampaignEditorScreen from '../campaigns/CampaignEditorScreen';
import CampaignsScreen from '../campaigns/CampaignsScreen';

// Business Stories E1 «الحملات»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, TextInput, View: V } = require('react-native');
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
    BottomSheetTextInput: TextInput,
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
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me', type: 'OFFICE' } }),
}));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
// The audience sheet's own data (A1): none needed here
jest.mock('@/features/business-stories/audience/AudienceSheet', () => {
  const React = require('react');
  const Sheet = React.forwardRef(() => null);
  Sheet.displayName = 'AudienceSheet';
  return { __esModule: true, default: Sheet };
});
jest.mock('@/features/company/verification/ExpiryDatePicker', () => {
  const { TouchableOpacity, Text } = require('react-native');
  return {
    __esModule: true,
    default: ({ title, onChange, onClose }: any) => (
      <TouchableOpacity
        testID="date-picker"
        onPress={() => {
          onChange(title === 'من' ? new Date(2026, 11, 25) : new Date(2027, 0, 15));
          onClose();
        }}
      >
        <Text>{title}</Text>
      </TouchableOpacity>
    ),
  };
});
jest.mock('@/shared/api/user.service', () => ({
  userService: {
    getUserProperties: jest.fn().mockResolvedValue([
      { id: 'p1', location: 'السالمية', categoryLabel: 'شقة', images: [], price: 350 },
      { id: 'p2', location: 'حولي', categoryLabel: 'فيلا', images: [], price: 900 },
    ]),
  },
}));
const mockApi = {
  list: jest.fn(),
  get: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  act: jest.fn(),
  stats: jest.fn(),
};
jest.mock('@/shared/api/campaigns.service', () => ({
  campaignsService: new Proxy(
    {},
    { get: (_, k: string) => (...a: unknown[]) => (mockApi as any)[k](...a) },
  ),
}));

const NOW = Date.parse('2026-12-23T10:00:00.000Z');

const campaign = (over: Record<string, unknown> = {}) => ({
  id: 'cmp1',
  name: 'عروض الشتاء',
  description: 'خصومات',
  status: 'DRAFT',
  actions: ['start', 'archive'],
  audience: null,
  startsAt: '2026-12-24T21:00:00.000Z',
  endsAt: '2027-01-15T20:59:59.999Z',
  listings: [
    { id: 'p1', type: 'SALE', category: 'APARTMENT', location: 'السالمية', coverUrl: null, active: true },
    { id: 'p9', type: 'SALE', category: 'VILLA', location: 'الجابرية', coverUrl: null, active: false },
  ],
  storyCount: 2,
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  ...over,
});

async function wrap(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return await render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

describe('campaign dates (Kuwait days)', () => {
  it('a day starts and ends in Kuwait time', () => {
    expect(startOfDay('2026-12-25')).toBe('2026-12-24T21:00:00.000Z');
    expect(endOfDay('2027-01-15')).toBe('2027-01-15T20:59:59.999Z');
    expect(kuwaitDayOf('2026-12-24T21:00:00.000Z')).toBe('2026-12-25');
    expect(kuwaitDayOf('2027-01-15T20:59:59.999Z')).toBe('2027-01-15');
  });

  it('reads as a range, one end, or none', () => {
    expect(datesLabel(campaign())).toBe('25/12/2026 – 15/1/2027');
    expect(datesLabel(campaign({ endsAt: null }))).toBe('من 25/12/2026');
    expect(datesLabel(campaign({ startsAt: null }))).toBe('حتى 15/1/2027');
    expect(datesLabel(campaign({ startsAt: null, endsAt: null }))).toBe('بدون تاريخ');
  });
});

describe('CampaignsScreen', () => {
  it('each campaign with its status, dates, counts and a closed listing flagged', async () => {
    mockApi.list.mockResolvedValue([campaign(), campaign({ id: 'cmp2', name: 'رمضان', status: 'ACTIVE', listings: [], storyCount: 0, startsAt: null, endsAt: null })]);
    await wrap(<CampaignsScreen />);
    expect(await screen.findByText('عروض الشتاء')).toBeTruthy();
    expect(screen.getByText('مسودة')).toBeTruthy();
    expect(screen.getByText('نشطة')).toBeTruthy();
    expect(screen.getByText('25/12/2026 – 15/1/2027')).toBeTruthy();
    expect(screen.getByText('قصتان · إعلانان')).toBeTruthy();
    expect(screen.getByText('لا قصص · بدون إعلانات')).toBeTruthy();
    expect(screen.getByTestId('campaign-closed-cmp1')).toBeTruthy();
    expect(screen.getByText('إعلان مغلق')).toBeTruthy();
    expect(screen.queryByTestId('campaign-closed-cmp2')).toBeNull();

    await fireEvent.press(screen.getByTestId('campaign-cmp1'));
    expect(mockRouter.push).toHaveBeenCalledWith('/campaign/cmp1');
    await fireEvent.press(screen.getByTestId('campaigns-create'));
    expect(mockRouter.push).toHaveBeenCalledWith('/campaign/new');
  });

  it('none yet', async () => {
    mockApi.list.mockResolvedValue([]);
    await wrap(<CampaignsScreen />);
    expect(await screen.findByTestId('campaigns-empty')).toBeTruthy();
  });
});

describe('CampaignEditorScreen', () => {
  it('a new campaign: name, listings and dates are saved as a draft, then it opens', async () => {
    mockParams = { id: 'new' };
    mockApi.create.mockResolvedValue({ ...campaign({ id: 'cmpNew' }), stories: [] });
    await wrap(<CampaignEditorScreen />);
    await fireEvent.changeText(screen.getByTestId('campaign-name'), '  عروض الشتاء ');
    await fireEvent.changeText(screen.getByTestId('campaign-description'), 'خصومات');
    await fireEvent.press(await screen.findByTestId('campaign-listing-p2'));
    await fireEvent.press(screen.getByTestId('campaign-start'));
    await fireEvent.press(screen.getByTestId('date-picker'));
    await fireEvent.press(screen.getByTestId('campaign-end'));
    await fireEvent.press(screen.getByTestId('date-picker'));
    expect(screen.getByText('25/12/2026')).toBeTruthy();
    // Stories come once it's saved
    expect(screen.queryByTestId('campaign-add-story')).toBeNull();
    expect(screen.queryByTestId('campaign-remove')).toBeNull();

    await act(async () => {
      await fireEvent.press(screen.getByTestId('campaign-save'));
    });
    await waitFor(() => expect(mockApi.create).toHaveBeenCalled());
    expect(mockApi.create).toHaveBeenCalledWith({
      name: 'عروض الشتاء',
      description: 'خصومات',
      propertyIds: ['p2'],
      audience: null,
      startsAt: '2026-12-24T21:00:00.000Z',
      endsAt: '2027-01-15T20:59:59.999Z',
    });
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/campaign/cmpNew'));
  });

  it('a name is needed', async () => {
    mockParams = { id: 'new' };
    await wrap(<CampaignEditorScreen />);
    await fireEvent.press(screen.getByTestId('campaign-save'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'اكتب اسم الحملة');
    expect(mockApi.create).not.toHaveBeenCalled();
  });

  it('a saved one: filled in, its stories, a closed listing kept and flagged, «قصة جديدة في الحملة»', async () => {
    mockParams = { id: 'cmp1' };
    mockApi.get.mockResolvedValue({
      ...campaign(),
      stories: [
        { id: 's1', state: 'SCHEDULED', mediaType: 'IMAGE', previewUrl: 'https://m', previewUrlExpiresAt: null, caption: null, publishedAt: null, publishAt: new Date(NOW + 3600_000).toISOString() },
        { id: 's2', state: 'LIVE', mediaType: 'VIDEO', previewUrl: null, previewUrlExpiresAt: null, caption: null, publishedAt: '2026-12-23T09:00:00.000Z', publishAt: null },
      ],
    });
    mockApi.update.mockResolvedValue({ ...campaign(), stories: [] });
    await wrap(<CampaignEditorScreen />);
    expect(await screen.findByDisplayValue('عروض الشتاء')).toBeTruthy();
    expect(screen.getByDisplayValue('خصومات')).toBeTruthy();
    expect(screen.getByTestId('campaign-story-state-s1').props.children).toBe('مجدولة');
    expect(screen.getByTestId('campaign-story-state-s2').props.children).toBe('منشورة');
    // p9 closed since: still in it, flagged
    await waitFor(() => expect(screen.getByTestId('campaign-listing-p9')).toBeTruthy());
    expect(screen.getByText('مغلق')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('campaign-add-story'));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/stories/new',
      params: { campaignId: 'cmp1' },
    });

    // Taking the closed one out, and the end date off
    await fireEvent.press(screen.getByTestId('campaign-listing-p9'));
    await fireEvent.press(screen.getByTestId('campaign-end-clear'));
    await act(async () => {
      await fireEvent.press(screen.getByTestId('campaign-save'));
    });
    await waitFor(() => expect(mockApi.update).toHaveBeenCalled());
    expect(mockApi.update).toHaveBeenCalledWith('cmp1', {
      name: 'عروض الشتاء',
      description: 'خصومات',
      propertyIds: ['p1'],
      audience: null,
      startsAt: '2026-12-24T21:00:00.000Z',
      endsAt: null,
    });
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
  });

  it('delete asks first: its stories stay, unlinked', async () => {
    mockParams = { id: 'cmp1' };
    mockApi.get.mockResolvedValue({ ...campaign(), stories: [] });
    mockApi.remove.mockResolvedValue(undefined);
    await wrap(<CampaignEditorScreen />);
    expect(await screen.findByTestId('campaign-no-stories')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('campaign-remove'));
    const [title, message, buttons] = (showAlert as jest.Mock).mock.calls[0];
    expect(title).toBe('حذف الحملة');
    expect(message).toBe('تبقى قصصها منشورة، لكن بدون حملة.');
    await act(async () => {
      buttons[1].onPress();
    });
    await waitFor(() => expect(mockApi.remove).toHaveBeenCalledWith('cmp1'));
  });

  it('could not load', async () => {
    mockParams = { id: 'cmp1' };
    mockApi.get.mockRejectedValue(new Error('x'));
    await wrap(<CampaignEditorScreen />);
    expect(await screen.findByTestId('campaign-load-failed')).toBeTruthy();
  });
});

describe('campaign states (E3)', () => {
  const open = async (over: Record<string, unknown>) => {
    mockParams = { id: 'cmp1' };
    mockApi.get.mockResolvedValue({ ...campaign(over), stories: [] });
    mockApi.act.mockResolvedValue({ ...campaign(), stories: [] });
    await wrap(<CampaignEditorScreen />);
    await screen.findByTestId('campaign-status-panel');
  };

  it('a draft: «جدولة الحملة» when it starts later; done at once', async () => {
    await open({ startsAt: '2099-01-01T21:00:00.000Z', endsAt: null });
    expect(screen.getByText('جدولة الحملة')).toBeTruthy();
    expect(screen.getByText('أرشفة')).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByTestId('campaign-action-start'));
    });
    await waitFor(() => expect(mockApi.act).toHaveBeenCalledWith('cmp1', 'start'));
    expect(showAlert).not.toHaveBeenCalled();
  });

  it('running: pausing asks first, saying its stories are hidden; ends on its own', async () => {
    await open({ status: 'ACTIVE', actions: ['pause', 'complete'] });
    expect(screen.getByTestId('campaign-auto').props.children).toBe('تنتهي تلقائياً في 15/1/2027');
    await fireEvent.press(screen.getByTestId('campaign-action-pause'));
    const [title, message, buttons] = (showAlert as jest.Mock).mock.calls[0];
    expect(title).toBe('إيقاف مؤقت');
    expect(message).toContain('تختفي قصصها عن العملاء');
    expect(mockApi.act).not.toHaveBeenCalled();
    await act(async () => {
      buttons[1].onPress();
    });
    await waitFor(() => expect(mockApi.act).toHaveBeenCalledWith('cmp1', 'pause'));
  });

  it('paused: the banner, «استئناف», and no new story into it', async () => {
    await open({ status: 'PAUSED', actions: ['resume', 'complete'] });
    expect(screen.getByTestId('campaign-banner-PAUSED')).toBeTruthy();
    expect(screen.getByText('استئناف')).toBeTruthy();
    expect(screen.queryByTestId('campaign-add-story')).toBeNull();
    // Still editable
    expect(screen.getByTestId('campaign-save')).toBeTruthy();
  });

  it('archived: read only, no actions, no save', async () => {
    await open({ status: 'ARCHIVED', actions: [] });
    expect(screen.getByTestId('campaign-banner-ARCHIVED')).toBeTruthy();
    expect(screen.queryByTestId('campaign-save')).toBeNull();
    expect(screen.queryByTestId('campaign-add-story')).toBeNull();
    expect(screen.queryByTestId('campaign-action-start')).toBeNull();
  });
});

describe('«الأداء» (E2)', () => {
  const stats = {
    reach: 1234,
    views: 2000,
    engaged: 250,
    engagementRate: 0.2026,
    interested: 12,
    inquiries: 7,
    votes: 3,
    viewings: 2,
    leads: 9,
    qualified: 4,
    converted: 1,
    stories: [
      {
        storyId: 's1',
        mediaType: 'IMAGE',
        publishedAt: '2026-12-23T08:00:00.000Z',
        state: 'LIVE',
        caption: 'شقة البحر',
        views: 1500,
        interested: 10,
        inquiries: 5,
        votes: 0,
        viewings: 2,
      },
      {
        storyId: 'gone',
        mediaType: 'VIDEO',
        publishedAt: '2026-11-20T08:00:00.000Z',
        state: 'GONE',
        caption: null,
        views: 500,
        interested: 2,
        inquiries: 2,
        votes: 3,
        viewings: 0,
      },
    ],
  };
  const open = async () => {
    mockParams = { id: 'cmp1' };
    mockApi.get.mockResolvedValue({ ...campaign({ status: 'ACTIVE', actions: ['pause', 'complete'] }), stories: [] });
    await wrap(<CampaignEditorScreen />);
    await screen.findByTestId('campaign-tab-stats');
  };

  it('fetched only when opened; real counts, per story as cards', async () => {
    mockApi.stats.mockResolvedValue(stats);
    await open();
    expect(mockApi.stats).not.toHaveBeenCalled();
    await act(async () => {
      await fireEvent.press(screen.getByTestId('campaign-tab-stats'));
    });
    await screen.findByTestId('campaign-stats');
    expect(mockApi.stats).toHaveBeenCalledWith('cmp1');
    expect(screen.getByText('1,234')).toBeTruthy();
    expect(screen.getByText('20%')).toBeTruthy();
    expect(screen.queryByText(/تقديري/)).toBeNull();
    expect(screen.getByTestId('campaign-stats-story-s1')).toBeTruthy();
    expect(screen.getByText('شقة البحر')).toBeTruthy();
    expect(screen.getByText(/محفوظة الأرقام/)).toBeTruthy();
    // No «حفظ» on this tab
    expect(screen.queryByTestId('campaign-save')).toBeNull();
    await act(async () => {
      await fireEvent.press(screen.getByTestId('campaign-tab-details'));
    });
    expect(screen.getByTestId('campaign-save')).toBeTruthy();
  });

  it('nothing yet: says so', async () => {
    mockApi.stats.mockResolvedValueOnce({ ...stats, stories: [] });
    await open();
    await act(async () => {
      await fireEvent.press(screen.getByTestId('campaign-tab-stats'));
    });
    expect(await screen.findByTestId('campaign-stats-none')).toBeTruthy();
  });

  it('a new campaign has no tabs', async () => {
    mockParams = { id: 'new' };
    await wrap(<CampaignEditorScreen />);
    expect(screen.queryByTestId('campaign-tab-stats')).toBeNull();
  });
});

