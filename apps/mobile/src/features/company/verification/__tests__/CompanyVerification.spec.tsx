import { fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { ActionSheetIOS } from 'react-native';

import CompanyVerificationAction from '../CompanyVerificationAction';
import CompleteVerificationScreen from '../CompleteVerificationScreen';
import { formatFileMeta, formatSubmittedAt } from '../format';
import SubmitVerificationSheet from '../SubmitVerificationSheet';
import {
  useCompanyVerification,
  verificationStateOf,
} from '../useCompanyVerification';
import {
  type VerificationRequest,
  verificationService,
} from '../verification.service';

jest.mock('@gorhom/bottom-sheet');
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: () => jest.requireMock('expo-router').router,
  useFocusEffect: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file://license.jpg', name: 'license.jpg', size: 1000 }],
  }),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
// «رفع الرخصة» asks where from: these tests pick «الملفات (PDF)» (index 2)
jest
  .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
  .mockImplementation((_options, callback) => callback(2));
// The company's registered «التخصص» (null: an older company without one)
let mockSpecialty: string | null = null;
// The profile in use: a company, or an office (verified like one, owner)
let mockType: 'COMPANY' | 'OFFICE' = 'COMPANY';
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (state: object) => unknown) =>
    select({
      refreshProfile: jest.fn(),
      activeIdentity: {
        type: mockType,
        companyData: mockType === 'COMPANY' ? { specialty: mockSpecialty } : null,
      },
    }),
}));
jest.mock('../verification.service', () => ({
  verificationService: {
    get: jest.fn(),
    submit: jest.fn().mockResolvedValue({}),
    resubmit: jest.fn().mockResolvedValue({}),
  },
}));
jest.mock('../useCompanyVerification', () => ({
  ...jest.requireActual('../useCompanyVerification'),
  useCompanyVerification: jest.fn(),
}));

const { showAlert } = jest.requireMock('@/shared/utils/alert');
// The sheets' present(), from __mocks__/@gorhom/bottom-sheet
const { present } = jest.requireMock('@gorhom/bottom-sheet');
const { router } = jest.requireMock('expo-router');
const mockUseVerification = useCompanyVerification as jest.Mock;

const request = (over: Partial<VerificationRequest> = {}) =>
  ({
    id: 'vr-1',
    status: 'PENDING',
    licenseActivity: 'الاستشارات الهندسية والتصميم',
    licenseNumber: '98576389',
    licenseExpiry: '19 مايو 2029',
    licenseFileUrl: 'https://cdn/license.jpg',
    licenseFileName: 'license.jpg',
    licenseFileSize: 204800,
    licenseFileType: 'application/pdf',
    issues: null,
    submittedAt: '2026-09-11T09:35:00',
    reviewedAt: null,
    createdAt: '2026-09-11T09:35:00',
    ...over,
  }) as VerificationRequest;

const hook = (over: object) => ({
  identityId: 'company-1',
  request: null,
  state: 'none',
  refetch: jest.fn(),
  invalidate: jest.fn().mockResolvedValue(undefined),
  ...over,
});

beforeEach(() => jest.clearAllMocks());

describe('format', () => {
  it('writes the send time and the file line as in the design', () => {
    expect(formatSubmittedAt('2026-09-11T09:35:00')).toBe(
      '11 سبتمبر 09:35 صباحا',
    );
    expect(
      formatFileMeta('2024-10-15T10:00:00', 204800, 'application/pdf'),
    ).toBe('15 Oct, 2024 • 200 KB • PDF');
  });

  it('reads the state from the badge and the latest request', () => {
    expect(verificationStateOf({ isVerified: false, request: null })).toBe(
      'none',
    );
    expect(
      verificationStateOf({ isVerified: false, request: request() }),
    ).toBe('pending');
    expect(
      verificationStateOf({
        isVerified: false,
        request: request({ status: 'CHANGES_REQUESTED' }),
      }),
    ).toBe('changes-requested');
    expect(
      verificationStateOf({
        isVerified: true,
        request: request({ status: 'APPROVED' }),
      }),
    ).toBe('verified');
  });
});

describe('the card button', () => {
  it.each([
    ['none', 'طلب توثيق'],
    ['pending', 'طلبك قيد المراجعة'],
    ['changes-requested', 'استكمال البيانات'],
    ['verified', 'حساب موثق'],
  ])('%s shows «%s»', async (state, label) => {
    mockUseVerification.mockReturnValue(hook({ state, request: request() }));
    const { getByTestId } = await render(<CompanyVerificationAction />);
    expect(getByTestId(`verification-button-${state}`)).toHaveTextContent(
      label,
    );
  });

  it('«طلب توثيق» opens the form', async () => {
    mockUseVerification.mockReturnValue(hook({ state: 'none' }));
    const { getByTestId } = await render(<CompanyVerificationAction />);
    await fireEvent.press(getByTestId('verification-button-none'));
    expect(present).toHaveBeenCalled();
  });

  it('«استكمال البيانات» opens the screen to fix the fields', async () => {
    mockUseVerification.mockReturnValue(
      hook({
        state: 'changes-requested',
        request: request({ status: 'CHANGES_REQUESTED' }),
      }),
    );
    const { getByTestId } = await render(<CompanyVerificationAction />);
    await fireEvent.press(getByTestId('verification-button-changes-requested'));
    expect(router.push).toHaveBeenCalledWith('/company-verification');
  });

  it("an office's «استكمال البيانات» opens the office's screen", async () => {
    mockType = 'OFFICE';
    mockUseVerification.mockReturnValue(
      hook({
        state: 'changes-requested',
        request: request({ status: 'CHANGES_REQUESTED' }),
      }),
    );
    const { getByTestId } = await render(<CompanyVerificationAction />);
    await fireEvent.press(getByTestId('verification-button-changes-requested'));
    expect(router.push).toHaveBeenCalledWith(
      '/(office)/(more)/office-verification',
    );
    mockType = 'COMPANY';
  });

  it('under review, the details show the licence that was sent', async () => {
    mockUseVerification.mockReturnValue(
      hook({ state: 'pending', request: request() }),
    );
    const { getByText } = await render(<CompanyVerificationAction />);
    expect(getByText('تفاصيل طلب التوثيق')).toBeTruthy();
    expect(getByText('98576389')).toBeTruthy();
    expect(getByText('19 مايو 2029')).toBeTruthy();
    expect(getByText('الاستشارات الهندسية والتصميم')).toBeTruthy();
    expect(getByText('11 Sep, 2026 • 200 KB • PDF')).toBeTruthy();
  });
});

describe('«تقديم طلب توثيق»', () => {
  // QA: the image is required but its label had no *, so it looked optional
  it('marks what it requires with *, the image included; the rest has none', async () => {
    const screen = await render(
      <SubmitVerificationSheet identityId="company-1" onSent={jest.fn()} />,
    );
    const mark = (label: string) =>
      within(screen.getByTestId(`field-label-${label}`)).queryByTestId('required-mark');
    // Checked before sending: the licence number and its image
    expect(mark('رقم الرخصة')).toBeTruthy();
    expect(mark('الصورة')).toBeTruthy();
    // A company's activity and the expiry date may be left empty
    expect(mark('النشاط')).toBeNull();
    expect(mark('تاريخ انتهاء')).toBeNull();
  });

  // QA: closed without sending, it kept what was typed when reopened
  it('closed without sending, it opens empty next time', async () => {
    const { getByTestId } = await render(
      <SubmitVerificationSheet identityId="company-1" onSent={jest.fn()} />,
    );
    await fireEvent.changeText(getByTestId('verification-license-number'), '6743963845');
    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-license-file')).toHaveTextContent(/license\.jpg/),
    );

    await fireEvent.press(getByTestId('verification-sheet-close'));

    expect(getByTestId('verification-license-number').props.value).toBe('');
    expect(getByTestId('verification-license-file')).not.toHaveTextContent(/license\.jpg/);
  });

  // QA: one digit and 50+ were accepted; owner: 5 to 10 digits
  it('«رقم الرخصة» takes 5 to 10 digits: shorter says why inline, longer stops at 10', async () => {
    const { getByTestId, queryByTestId } = await render(
      <SubmitVerificationSheet identityId="company-1" onSent={jest.fn()} />,
    );
    const field = () => getByTestId('verification-license-number');

    await fireEvent.changeText(field(), '1'.repeat(50));
    expect(field().props.value).toBe('1111111111');
    // Arabic digits become western; letters and symbols are dropped
    await fireEvent.changeText(field(), '١٢٣-ab');
    expect(field().props.value).toBe('123');

    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-license-file')).toHaveTextContent(/license\.jpg/),
    );
    await fireEvent.press(getByTestId('verification-submit'));
    expect(getByTestId('verification-license-number-error')).toHaveTextContent(
      'رقم الرخصة يجب أن يكون من 5 إلى 10 أرقام',
    );
    expect(verificationService.submit).not.toHaveBeenCalled();

    await fireEvent.changeText(field(), '12345');
    expect(queryByTestId('verification-license-number-error')).toBeNull();
  });

  it('needs the licence number and image, then sends them', async () => {
    const onSent = jest.fn();
    const { getByTestId } = await render(
      <SubmitVerificationSheet identityId="company-1" onSent={onSent} />,
    );

    await fireEvent.press(getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'رقم الرخصة مطلوب');

    await fireEvent.changeText(
      getByTestId('verification-license-number'),
      '6743963845',
    );
    await fireEvent.press(getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'صورة الرخصة مطلوبة');

    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-license-file')).toHaveTextContent(
        /license\.jpg/,
      ),
    );
    await fireEvent.press(getByTestId('verification-submit'));

    await waitFor(() => expect(onSent).toHaveBeenCalled());
    expect(verificationService.submit).toHaveBeenCalledWith('company-1', {
      licenseNumber: '6743963845',
      licenseActivity: undefined,
      licenseExpiry: undefined,
      file: expect.objectContaining({ uri: 'file://license.jpg' }),
    });
  });
});

// QA: a company could ask to be verified under another specialty
describe('«تقديم طلب توثيق» with a registered specialty', () => {
  afterEach(() => {
    mockSpecialty = null;
  });

  it('shows it fixed, with no list to pick from, and sends it', async () => {
    mockSpecialty = 'مقاولات';
    const onSent = jest.fn();
    const { getByTestId, queryByTestId, getByText } = await render(
      <SubmitVerificationSheet identityId="company-1" onSent={onSent} />,
    );

    expect(getByTestId('verification-specialty-locked')).toBeTruthy();
    expect(getByText('مقاولات')).toBeTruthy();
    expect(queryByTestId('verification-activity')).toBeNull();

    await fireEvent.changeText(
      getByTestId('verification-license-number'),
      '6743963845',
    );
    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-license-file')).toHaveTextContent(
        /license\.jpg/,
      ),
    );
    await fireEvent.press(getByTestId('verification-submit'));

    await waitFor(() => expect(onSent).toHaveBeenCalled());
    expect(verificationService.submit).toHaveBeenLastCalledWith(
      'company-1',
      expect.objectContaining({ licenseActivity: 'مقاولات' }),
    );
  });
});

describe('«استكمال بيانات طلب التوثيق»', () => {
  const sentBack = request({
    status: 'CHANGES_REQUESTED',
    issues: {
      licenseNumber: 'غير مطابق لصورة الرخصة، يرجى ادخاله مرة اخرى.',
    },
  });

  it('asks only the fields sent back, and lists the rest as accepted', async () => {
    mockUseVerification.mockReturnValue(
      hook({ state: 'changes-requested', request: sentBack }),
    );
    const { getByText, queryByText, getByTestId } = await render(
      <CompleteVerificationScreen />,
    );

    expect(
      getByText(
        /رقم الرخصة الذي ادخلته “98576389” غير مطابق لصورة الرخصة/,
      ),
    ).toBeTruthy();
    expect(getByTestId('verification-new-license-number')).toBeTruthy();
    expect(queryByText('استبدال صورة الرخصة')).toBeNull();
    expect(
      getByText('صورة الرخصة، النشاط وتاريخ الانتهاء تم قبولها ولا تحتاج إلى تعديل.'),
    ).toBeTruthy();
  });

  it('sends back only the new licence number', async () => {
    mockUseVerification.mockReturnValue(
      hook({ state: 'changes-requested', request: sentBack }),
    );
    const { getByTestId } = await render(<CompleteVerificationScreen />);

    await fireEvent.press(getByTestId('verification-resubmit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'يرجى ادخال رقم الرخصة');

    await fireEvent.changeText(
      getByTestId('verification-new-license-number'),
      '6743963845',
    );
    await fireEvent.press(getByTestId('verification-resubmit'));

    await waitFor(() =>
      expect(verificationService.resubmit).toHaveBeenCalledWith('company-1', {
        licenseNumber: '6743963845',
        licenseActivity: undefined,
        licenseExpiry: undefined,
        file: undefined,
      }),
    );
    expect(present).toHaveBeenCalled();
  });
});

// QA: an office got the contractors' النشاط list (تشطيبات، بناء…); it ticks
// its own three activities instead
describe("an office's النشاط", () => {
  beforeEach(() => {
    mockType = 'OFFICE';
  });
  afterEach(() => {
    mockType = 'COMPANY';
  });

  it('shows the three activities as checkboxes, not the contractors’ list', async () => {
    const { getByTestId, queryByTestId } = await render(
      <SubmitVerificationSheet identityId="office-1" onSent={jest.fn()} />,
    );
    expect(getByTestId('office-activity-إدارة أملاك الغير')).toBeTruthy();
    expect(getByTestId('office-activity-بيع وشراء وتأجير')).toBeTruthy();
    expect(getByTestId('office-activity-تقييم عقاري')).toBeTruthy();
    expect(queryByTestId('verification-activity')).toBeNull();
  });

  it('needs one, then sends the ticked ones', async () => {
    const onSent = jest.fn();
    const { getByTestId } = await render(
      <SubmitVerificationSheet identityId="office-1" onSent={onSent} />,
    );
    await fireEvent.press(getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'اختر نشاط المكتب');

    await fireEvent.press(getByTestId('office-activity-تقييم عقاري'));
    await fireEvent.press(getByTestId('office-activity-إدارة أملاك الغير'));
    expect(getByTestId('office-activity-تقييم عقاري').props.accessibilityState).toEqual(
      expect.objectContaining({ checked: true }),
    );
    await fireEvent.changeText(getByTestId('verification-license-number'), '123456');
    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-license-file')).toHaveTextContent(/license\.jpg/),
    );
    await fireEvent.press(getByTestId('verification-submit'));

    await waitFor(() => expect(onSent).toHaveBeenCalled());
    // In the list's order, whatever the tap order
    expect(verificationService.submit).toHaveBeenLastCalledWith(
      'office-1',
      expect.objectContaining({ licenseActivity: 'إدارة أملاك الغير، تقييم عقاري' }),
    );
  });

  it('sent back, starts from what it sent and resubmits the new ticks', async () => {
    mockUseVerification.mockReturnValue(
      hook({
        identityId: 'office-1',
        state: 'changes-requested',
        request: request({
          status: 'CHANGES_REQUESTED',
          licenseActivity: 'بيع وشراء وتأجير',
          issues: { licenseActivity: 'النشاط غير مطابق للرخصة' },
        }),
      }),
    );
    const { getByTestId } = await render(<CompleteVerificationScreen />);
    expect(
      getByTestId('office-activity-بيع وشراء وتأجير').props.accessibilityState,
    ).toEqual(expect.objectContaining({ checked: true }));

    await fireEvent.press(getByTestId('office-activity-بيع وشراء وتأجير'));
    await fireEvent.press(getByTestId('verification-resubmit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'اختر نشاط المكتب');

    await fireEvent.press(getByTestId('office-activity-تقييم عقاري'));
    await fireEvent.press(getByTestId('verification-resubmit'));
    await waitFor(() =>
      expect(verificationService.resubmit).toHaveBeenCalledWith(
        'office-1',
        expect.objectContaining({ licenseActivity: 'تقييم عقاري' }),
      ),
    );
  });
});
