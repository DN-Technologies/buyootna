import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { plansService } from '@/shared/api/plans.service';

import AccountBalanceScreen from '../account-balance';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: mockPush, replace: jest.fn() }),
}));

jest.mock('expo-image', () => ({ Image: () => null }));

jest.mock('@/shared/components/ui/SafeLinearGradient', () => {
  const { View } = require('react-native');
  return { SafeLinearGradient: View };
});

jest.mock('@/shared/navigation/newAdLauncher', () => ({ startNewAd: jest.fn() }));

jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: { id: 'u1' } }),
}));

jest.mock('@/shared/api/plans.service', () => ({
  plansService: { getWallet: jest.fn() },
}));

const wallet = {
  freeAdsRemaining: 0,
  slots: [{ id: 's1' }],
  balanceCounts: { gold: 0, silver: 1, regular: 2 },
  history: [1, 2, 3, 4].map((n) => ({
    id: `h${n}`,
    displayId: `ID:${n}`,
    planName: `الباقة ${n}`,
    planSlug: 'basic',
    status: 'ACTIVE' as const,
    dateText: `تاريخ ${n}`,
    createdAt: '2026-10-01',
    adsRemaining: 1,
  })),
};

async function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const utils = await render(
    <QueryClientProvider client={queryClient}>
      <AccountBalanceScreen />
    </QueryClientProvider>,
  );
  return { ...utils, queryClient };
}

describe('AccountBalanceScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (plansService.getWallet as jest.Mock).mockResolvedValue(wallet);
  });

  it('renders balance counts and a 3-item history preview', async () => {
    const { findByText, getByText, queryByText } = await renderScreen();

    expect(await findByText('الباقة 1')).toBeTruthy();
    expect(getByText('2')).toBeTruthy(); // اعلان عادي
    expect(getByText('1')).toBeTruthy(); // اعلان مميز = the silver credit
    expect(getByText('اعلان عادي')).toBeTruthy();
    expect(getByText('اعلان مميز')).toBeTruthy();
    expect(getByText('ID:3')).toBeTruthy();
    expect(queryByText('الباقة 4')).toBeNull();
  });

  it('caches the full wallet payload so slots stay available to add-listing', async () => {
    const { findByText, queryClient } = await renderScreen();
    await findByText('الباقة 1');

    expect(queryClient.getQueryData(['wallet'])).toEqual(wallet);
  });

  it('with bundles: «إضافة إعلان» and «استعرض الباقات» under the list', async () => {
    const { findByText, getByTestId } = await renderScreen();
    await findByText('الباقة 1');

    expect(getByTestId('account-balance-add-ad')).toBeTruthy();
    fireEvent.press(getByTestId('account-balance-plans'));
    expect(mockPush).toHaveBeenCalledWith('/plans');
  });

  it('empty (Figma 10634:93343): 0 and 0, only «استعرض الباقات», no history', async () => {
    (plansService.getWallet as jest.Mock).mockResolvedValue({
      freeAdsRemaining: 0,
      slots: [],
      balanceCounts: { gold: 0, silver: 0, regular: 0 },
      history: [],
    });
    const { findByText, getAllByText, queryByText, queryByTestId } =
      await renderScreen();

    expect(await findByText('اعلان عادي')).toBeTruthy();
    expect(getAllByText('0')).toHaveLength(2);
    expect(queryByText('سجل الاعلانات')).toBeNull();
    expect(queryByTestId('account-balance-add-ad')).toBeNull();
    expect(getAllByText('استعرض الباقات')).toHaveLength(1);
  });

  it('opens the full history from عرض الكل', async () => {
    const { findByText } = await renderScreen();
    fireEvent.press(await findByText('عرض الكل'));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/package-history'));
  });
});
