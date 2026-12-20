import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { ListingInsight, MatchingInsights } from '@/shared/api/matchingInsights.service';

import MatchingInsightsScreen from '../insights/MatchingInsightsScreen';
import { clients, INSIGHTS_TEXT } from '../insights/strings';

// Business Stories D3 «المطابقة»

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('expo-image', () => {
  const { View } = require('react-native');
  return { Image: View };
});
const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me', type: 'OFFICE' } }),
}));
let mockFlag = true;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => mockFlag }));
const mockGet = jest.fn();
jest.mock('@/shared/api/matchingInsights.service', () => ({
  matchingInsightsService: { get: () => mockGet() },
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const ad = (over: Partial<ListingInsight> = {}): ListingInsight => ({
  listing: { id: 'ad', type: 'SALE', category: 'APARTMENT', location: 'السالمية', active: true },
  matched: 3,
  criteria: [
    { key: 'type', met: 3, stated: 3 },
    { key: 'beds', met: 1, stated: 2 },
  ],
  engagement: { stories: 2, sent: 4, viewed: 3, interested: 2, viewings: 1 },
  ...over,
});
const answer = (listings: ListingInsight[], over: Partial<MatchingInsights> = {}) => ({
  days: 30,
  liveTotal: 1,
  liveChecked: 1,
  listings,
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockFlag = true;
});

describe('MatchingInsightsScreen', () => {
  it('per ad: who it suits now, per criterion, and what its stories brought', async () => {
    mockGet.mockResolvedValue(answer([ad()]));
    await render(<MatchingInsightsScreen />, { wrapper });
    expect(await screen.findByTestId('insight-ad')).toBeTruthy();
    expect(screen.getByText('شقة للبيع · السالمية')).toBeTruthy();
    expect(screen.getByTestId('insight-ad-matched')).toHaveTextContent('يناسب الآن 3 عملاء');
    expect(screen.getByTestId('criterion-beds')).toHaveTextContent('الغرف1 من 2');
    expect(screen.getByText('2 قصص أرسلتها للمطابقين')).toBeTruthy();
    expect(screen.getByTestId('insight-ad-sent')).toHaveTextContent('4');
    expect(screen.getByTestId('insight-ad-viewed')).toHaveTextContent('3');
    expect(screen.getByTestId('insight-ad-interested')).toHaveTextContent('2');
    expect(screen.getByTestId('insight-ad-viewings')).toHaveTextContent('1');
    expect(screen.queryByTestId('insights-how-to')).toBeNull();
  });

  it('no story to matches yet: says how', async () => {
    mockGet.mockResolvedValue(answer([ad({ engagement: null })], { liveTotal: 140, liveChecked: 100 }));
    await render(<MatchingInsightsScreen />, { wrapper });
    expect(await screen.findByTestId('insights-how-to')).toBeTruthy();
    expect(screen.getByText(INSIGHTS_TEXT.noStory)).toBeTruthy();
    expect(screen.getByText('تُحسب المطابقة لأحدث 100 إعلاناً فعالاً')).toBeTruthy();
  });

  it('closed and deleted ads', async () => {
    mockGet.mockResolvedValue(
      answer([
        ad({ listing: { ...ad().listing!, active: false }, matched: null, criteria: [] }),
        ad({ listing: null, matched: null, criteria: [] }),
      ]),
    );
    await render(<MatchingInsightsScreen />, { wrapper });
    expect(await screen.findByText(INSIGHTS_TEXT.closed)).toBeTruthy();
    expect(screen.getByText('شقة للبيع · السالمية · الإعلان غير متاح')).toBeTruthy();
    expect(screen.getByTestId('insight-deleted')).toHaveTextContent(/إعلانات محذوفة/);
  });

  it('nothing at all: the how-to and the client book', async () => {
    mockGet.mockResolvedValue(answer([]));
    await render(<MatchingInsightsScreen />, { wrapper });
    expect(await screen.findByTestId('insights-empty')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('insights-open-clients'));
    expect(mockRouter.push).toHaveBeenCalledWith('/company-clients');
  });

  it('an error offers to try again', async () => {
    mockGet.mockRejectedValueOnce(new Error('x')).mockResolvedValue(answer([ad()]));
    await render(<MatchingInsightsScreen />, { wrapper });
    await fireEvent.press(await screen.findByText(INSIGHTS_TEXT.retry));
    await waitFor(() => expect(screen.getByTestId('insight-ad')).toBeTruthy());
  });

  it('flag off: asks for nothing, shows nothing', async () => {
    mockFlag = false;
    await render(<MatchingInsightsScreen />, { wrapper });
    expect(screen.queryByTestId('insights-list')).toBeNull();
    expect(mockGet).not.toHaveBeenCalled();
  });
});

describe('clients', () => {
  it('counts in Arabic', () => {
    expect([1, 2, 3, 10, 11, 100, 103].map(clients)).toEqual([
      'عميل واحد',
      'عميلان',
      '3 عملاء',
      '10 عملاء',
      '11 عميلاً',
      '100 عميل',
      '103 عملاء',
    ]);
    expect(INSIGHTS_TEXT.suits(0)).toBe('لا يناسب أحداً من عملائك الآن');
  });
});
