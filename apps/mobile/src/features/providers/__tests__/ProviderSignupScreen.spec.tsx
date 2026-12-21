import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { useTermsAgreement } from '@/features/auth/terms';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { showAlert } from '@/shared/utils/alert';

import { providersApi } from '../api';
import ProviderSignupScreen from '../components/ProviderSignupScreen';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('@/shared/navigation/getIdentityHomeRoute', () => ({
  resetToIdentityHome: jest.fn(),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

// The date picker: the last one shown, to pick a date with
let mockPicker: { onChange: (event: { type: string }, date?: Date) => void } | null = null;
jest.mock('@react-native-community/datetimepicker', () => (props: typeof mockPicker) => {
  mockPicker = props;
  return null;
});

const photo = (name: string) => ({ uri: `file:///${name}`, name, mimeType: 'image/jpeg' });
jest.mock('@/shared/utils/pickImage', () => ({
  pickSquareImage: jest.fn(async () => photo('avatar.jpg')),
  pickPhoto: jest.fn(async (name: string) => photo(name)),
  takePhoto: jest.fn(async (name: string) => photo(name)),
}));

jest.mock('../api', () => ({
  ...jest.requireActual('../api'),
  providersApi: {
    trades: jest.fn(),
    create: jest.fn(),
    mine: jest.fn(),
    update: jest.fn(),
    setAvatar: jest.fn(),
    addPortfolio: jest.fn(),
    removePortfolio: jest.fn(),
    identityCheck: jest.fn(),
    submit: jest.fn(),
  },
}));

// The account: an individual just signed up, or one with a provider persona
type Persona = { id: string; type: string; individualData?: { name: string } };
const mockAuth = {
  activeIdentity: null as Persona | null,
  identities: [] as Persona[],
  user: { id: 'u1', name: null },
  switchIdentity: jest.fn(async (id: string) => {
    mockAuth.activeIdentity = mockAuth.identities.find((i) => i.id === id) ?? {
      id,
      type: 'PROVIDER',
    };
  }),
  refreshProfile: jest.fn(async () => {
    if (!mockAuth.identities.some((i) => i.type === 'PROVIDER')) {
      mockAuth.identities = [...mockAuth.identities, { id: 'prov-1', type: 'PROVIDER' }];
    }
  }),
};
jest.mock('@/shared/store/useAuthStore', () => {
  const useAuthStore = (selector: (s: typeof mockAuth) => unknown) => selector(mockAuth);
  useAuthStore.getState = () => mockAuth;
  return { useAuthStore };
});

const TRADES = [
  {
    id: 'electrical',
    label: 'الأعمال الكهربائية',
    services: [
      { id: 'electrical.wiring', label: 'تمديدات كهربائية' },
      { id: 'electrical.lighting', label: 'تركيب وحدات إنارة' },
    ],
  },
  {
    id: 'plumbing',
    label: 'السباكة والأعمال الصحية',
    services: [{ id: 'plumbing.leaks', label: 'كشف وإصلاح التسربات' }],
  },
];

const base = {
  identityId: 'prov-1',
  name: 'أحمد علي',
  avatarUrl: null,
  dateOfBirth: '1990-05-20',
  mainTrade: 'electrical',
  trades: [],
  services: [],
  serviceAreas: [],
  experienceYears: null,
  bio: null,
  workingHours: null,
  acceptingRequests: true,
  portfolio: [],
  certificates: [],
  status: 'DRAFT',
  reviewIssues: null,
  submittedAt: null,
  reviewedAt: null,
  identityCheck: null,
};

const api = providersApi as jest.Mocked<typeof providersApi>;

const renderScreen = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ProviderSignupScreen />
    </QueryClientProvider>,
  );
};

// Picks from the photo library in the «إضافة صورة» choice
const chooseLibrary = async () => {
  const calls = (showAlert as jest.Mock).mock.calls;
  const buttons = calls[calls.length - 1][2] as { text: string; onPress: () => void }[];
  await act(async () => {
    buttons.find((b) => b.text === 'اختيار من المعرض')!.onPress();
  });
};

const pickDate = async (getByTestId: (id: string) => unknown, id: string, date: Date) => {
  await fireEvent.press(getByTestId(id) as never);
  await act(async () => mockPicker!.onChange({ type: 'set' }, date));
};

describe('«مقدم خدمة فردي» › the sign-up', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPicker = null;
    mockAuth.activeIdentity = { id: 'ind-1', type: 'INDIVIDUAL', individualData: { name: 'أحمد علي' } };
    mockAuth.identities = [mockAuth.activeIdentity];
    api.trades.mockResolvedValue(TRADES);
  });

  it('goes through every step, makes the profile, switches to it and sends it', async () => {
    api.create.mockResolvedValue({ ...base } as never);
    api.setAvatar.mockResolvedValue({ ...base, avatarUrl: 'https://x/a.jpg' } as never);
    api.update.mockImplementation(async (d) => ({ ...base, ...d }) as never);
    api.identityCheck.mockResolvedValue({ id: 'c1', status: 'DRAFT' });
    api.mine.mockResolvedValue({
      ...base,
      services: ['electrical.wiring'],
      serviceAreas: ['حولي'],
      identityCheck: { id: 'c1', status: 'DRAFT', issues: null, submittedAt: null, reviewedAt: null, hasImages: true },
    } as never);
    api.submit.mockResolvedValue({ ...base, status: 'PENDING' } as never);

    const screen = await renderScreen();
    const { getByTestId, getByText, findByText } = screen;
    await findByText('البيانات الشخصية');
    expect(getByTestId('provider-signup-progress').props.children).toBe('خطوة 7/1');
    // The account's name is there already
    expect(getByTestId('provider-name').props.value).toBe('أحمد علي');

    // 1. Photo and date of birth
    await fireEvent.press(getByTestId('provider-avatar'));
    await pickDate(getByTestId, 'provider-birth-date', new Date(1990, 4, 20));
    await fireEvent.press(getByTestId('provider-signup-next'));

    // 2. The trades: nothing is made until the terms are ticked
    await findByText('مجال التخصص');
    await fireEvent.press(getByTestId('provider-main-trade-electrical'));
    await fireEvent.press(getByTestId('provider-extra-trade-plumbing'));
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(api.create).not.toHaveBeenCalled();
    await act(async () => {
      useTermsAgreement.getState().setAccepted(true);
    });
    await fireEvent.press(getByTestId('provider-signup-next'));

    await findByText('الخدمات');
    expect(api.create).toHaveBeenCalledWith({
      name: 'أحمد علي',
      dateOfBirth: '1990-05-20',
      mainTrade: 'electrical',
      trades: ['plumbing'],
    });
    expect(mockAuth.switchIdentity).toHaveBeenCalledWith('prov-1');
    expect(api.setAvatar).toHaveBeenCalledWith(photo('avatar.jpg'));

    // 3. Services of both trades; at least one
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(getByText('اختر خدمة واحدة على الأقل')).toBeTruthy();
    await fireEvent.press(getByTestId('provider-service-electrical.wiring'));
    await fireEvent.press(getByTestId('provider-service-plumbing.leaks'));
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(api.update).toHaveBeenLastCalledWith({
      services: ['electrical.wiring', 'plumbing.leaks'],
    });

    // 4. Work details: an area is needed
    await findByText('تفاصيل العمل');
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(getByText('اختر منطقة خدمة واحدة على الأقل')).toBeTruthy();
    await fireEvent.press(getByTestId('provider-area-حولي'));
    await fireEvent.changeText(getByTestId('provider-experience'), '8');
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(api.update).toHaveBeenLastCalledWith({
      serviceAreas: ['حولي'],
      experienceYears: 8,
      bio: '',
      workingHours: null,
      acceptingRequests: true,
    });

    // 5. The portfolio is optional
    await findByText('معرض الأعمال');
    await fireEvent.press(getByText('تخطي'));

    // 6. The ID check: all of it, or nothing is sent
    await findByText('تحقق الهوية');
    expect(getByText(/تُستخدم هذه الصور للتحقق من هويتك فقط/)).toBeTruthy();
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(getByText('صورة البطاقة (الوجه) مطلوبة')).toBeTruthy();
    expect(getByText('الرقم المدني مطلوب')).toBeTruthy();
    expect(getByText('يجب الإقرار بأن إقامتك سارية وأنه يحق لك مزاولة هذا العمل')).toBeTruthy();
    expect(api.identityCheck).not.toHaveBeenCalled();

    for (const id of ['provider-id-front', 'provider-id-back', 'provider-id-selfie']) {
      await fireEvent.press(getByTestId(id));
      await chooseLibrary();
    }
    await fireEvent.changeText(getByTestId('provider-civil-id'), '290010123456');
    await pickDate(getByTestId, 'provider-civil-id-expiry', new Date(2030, 0, 31));
    await fireEvent.press(getByTestId('provider-declaration'));
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(api.identityCheck).toHaveBeenCalledWith({
      front: photo('civil-id-front.jpg'),
      back: photo('civil-id-back.jpg'),
      selfie: photo('selfie.jpg'),
      civilIdNumber: '290010123456',
      civilIdExpiry: '2030-01-31',
    });

    // 7. Review, then send
    await findByText('مراجعة الطلب');
    expect(getByText('تم رفع صور البطاقة المدنية والسلفي')).toBeTruthy();
    await fireEvent.press(getByText('إرسال الطلب'));
    await findByText('تم إرسال طلبك للمراجعة');
    expect(getByText(/سيتم مراجعة طلبك خلال 24 ساعة/)).toBeTruthy();
    expect(api.submit).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText('العودة الى الرئيسية'));
    expect(resetToIdentityHome).toHaveBeenCalledWith('PROVIDER');
    // The whole flow: seven steps, slow on a loaded machine
  }, 30_000);

  it('checks the personal details in Arabic before going on', async () => {
    const { getByTestId, getByText, findByText } = await renderScreen();
    await findByText('البيانات الشخصية');
    await fireEvent.changeText(getByTestId('provider-name'), 'اح');
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(getByText('الاسم الكامل قصير جداً')).toBeTruthy();
    expect(getByText('تاريخ الميلاد مطلوب')).toBeTruthy();
    expect(getByText('البيانات الشخصية')).toBeTruthy();
  });

  it('reopened half way, it switches to the provider and carries on from the server', async () => {
    mockAuth.identities = [...mockAuth.identities, { id: 'prov-1', type: 'PROVIDER' }];
    api.mine.mockResolvedValue({ ...base, services: ['electrical.wiring'] } as never);

    const { findByText, getByTestId } = await renderScreen();
    await findByText('تفاصيل العمل');
    expect(mockAuth.switchIdentity).toHaveBeenCalledWith('prov-1');
    expect(getByTestId('provider-signup-progress').props.children).toBe('خطوة 7/4');
  });

  it('an application already sent opens its home instead', async () => {
    mockAuth.activeIdentity = { id: 'prov-1', type: 'PROVIDER' };
    mockAuth.identities = [mockAuth.activeIdentity];
    api.mine.mockResolvedValue({ ...base, status: 'PENDING' } as never);
    await renderScreen();
    await waitFor(() => expect(resetToIdentityHome).toHaveBeenCalledWith('PROVIDER'));
  });

  it('with the flag off (404), says it isn’t available and makes nothing', async () => {
    api.create.mockRejectedValue({ response: { status: 404 } });
    const { getByTestId, findByText, findByTestId } = await renderScreen();
    await findByText('البيانات الشخصية');
    await pickDate(getByTestId, 'provider-birth-date', new Date(1990, 4, 20));
    await fireEvent.press(getByTestId('provider-signup-next'));
    await findByText('مجال التخصص');
    await fireEvent.press(getByTestId('provider-main-trade-electrical'));
    await act(async () => {
      useTermsAgreement.getState().setAccepted(true);
    });
    await fireEvent.press(getByTestId('provider-signup-next'));
    expect(await findByTestId('provider-signup-unavailable')).toBeTruthy();
    expect(mockAuth.switchIdentity).not.toHaveBeenCalled();
  });
});
