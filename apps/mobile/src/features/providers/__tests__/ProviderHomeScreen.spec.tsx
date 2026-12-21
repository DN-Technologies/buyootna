import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';

import { providersApi } from '../api';
import ProviderHomeScreen from '../components/ProviderHomeScreen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useFocusEffect: () => {},
}));
jest.mock('@/features/auth/components/ProfileBottomSheet', () => () => null);
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));
jest.mock('../api', () => ({
  ...jest.requireActual('../api'),
  providersApi: { mine: jest.fn() },
}));

const mockAuth = {
  activeIdentity: {
    id: 'prov-1',
    type: 'PROVIDER',
    providerData: { name: 'أحمد علي', avatarUrl: null, status: 'PENDING' },
  } as Record<string, unknown> | null,
};
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (selector: (s: typeof mockAuth) => unknown) => selector(mockAuth),
}));

const mine = providersApi.mine as jest.Mock;

const profile = (over: object) => ({
  identityId: 'prov-1',
  name: 'أحمد علي',
  status: 'PENDING',
  reviewIssues: null,
  identityCheck: null,
  ...over,
});

const renderHome = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProviderHomeScreen />
    </QueryClientProvider>,
  );

describe('«مقدم خدمة فردي» › home after sign-up', () => {
  beforeEach(() => jest.clearAllMocks());

  it('PENDING: «طلبك قيد المراجعة»', async () => {
    mine.mockResolvedValue(profile({ status: 'PENDING' }));
    const { findByText, getByText } = await renderHome();
    expect(await findByText('طلبك قيد المراجعة')).toBeTruthy();
    expect(getByText('مرحباً، أحمد علي')).toBeTruthy();
  });

  it('CHANGES_REQUESTED: what to fix, and a way back into the form', async () => {
    mine.mockResolvedValue(
      profile({
        status: 'CHANGES_REQUESTED',
        reviewIssues: { name: 'الاسم لا يطابق البطاقة المدنية' },
        identityCheck: { status: 'CHANGES_REQUESTED', issues: { selfie: 'الصورة غير واضحة' } },
      }),
    );
    const { findByText, getByText } = await renderHome();
    expect(await findByText('مطلوب تعديل على طلبك')).toBeTruthy();
    expect(getByText('الاسم لا يطابق البطاقة المدنية')).toBeTruthy();
    expect(getByText('صورة السلفي')).toBeTruthy();
    await fireEvent.press(getByText('تعديل الطلب'));
    expect(router.push).toHaveBeenCalledWith('/(provider)/provider-signup');
  });

  it('REJECTED: the refusal and its reason', async () => {
    mine.mockResolvedValue(profile({ status: 'REJECTED', reviewIssues: { general: 'البيانات غير مكتملة' } }));
    const { findByText, getByText } = await renderHome();
    expect(await findByText('تعذر قبول طلبك')).toBeTruthy();
    expect(getByText('البيانات غير مكتملة')).toBeTruthy();
    expect(getByText('التبديل إلى حساب آخر')).toBeTruthy();
  });

  it('APPROVED: the placeholder home', async () => {
    mine.mockResolvedValue(profile({ status: 'APPROVED' }));
    const { findByText, getByText } = await renderHome();
    expect(await findByText('تم تفعيل حسابك')).toBeTruthy();
    expect(getByText(/قادمة في تحديث لاحق/)).toBeTruthy();
  });

  it('DRAFT (the app closed half way): the form opens again', async () => {
    mine.mockResolvedValue(profile({ status: 'DRAFT' }));
    const { findByText } = await renderHome();
    expect(await findByText('لم يكتمل طلبك')).toBeTruthy();
    expect(router.push).toHaveBeenCalledWith('/(provider)/provider-signup');
  });

  it('offline: the persona’s own status still shows', async () => {
    mine.mockRejectedValue(new Error('offline'));
    const { findByText } = await renderHome();
    expect(await findByText('طلبك قيد المراجعة')).toBeTruthy();
  });
});
