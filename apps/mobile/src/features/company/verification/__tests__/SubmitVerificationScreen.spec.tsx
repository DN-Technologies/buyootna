// First: its jest.mock calls must run before the modules they replace
// load (imports are lazy under jest-expo, a side-effect import is not)
import './verification.mocks';

import { fireEvent, render, waitFor } from '@testing-library/react-native';

import CompanyVerificationAction from '../CompanyVerificationAction';
import SubmitVerificationScreen from '../SubmitVerificationScreen';
import { verificationService } from '../verification.service';
import {
  consumeVerificationSent,
  markVerificationSent,
} from '../verificationRoutes';
import {
  hook,
  mine,
  mockState,
  mockUseVerification,
  present,
  router,
  showAlert,
} from './verification.mocks';

// Figma 10541:181051: a page now, not a sheet
describe('«تقديم طلب توثيق»', () => {
  beforeEach(() => {
    mockUseVerification.mockReturnValue(hook({ state: 'none' }));
  });

  const pickFile = async (screen: Awaited<ReturnType<typeof render>>) => {
    await fireEvent.press(screen.getByTestId('verification-license-file'));
    // Picked: the file and «استبدال صورة الرخصة» (10541:181198)
    await waitFor(() =>
      expect(screen.getByTestId('verification-replace-file')).toBeTruthy(),
    );
    expect(screen.getByText('license.jpg')).toBeTruthy();
  };

  // QA: the intro's two lines overlapped and its letters came apart (letter
  // spacing breaks Arabic on iOS; the paragraph wrapped left to right)
  it('lays the intro out right to left, without letter spacing', async () => {
    const { getByTestId } = await render(<SubmitVerificationScreen />);
    const intro = getByTestId('verification-intro');
    expect(intro).toHaveStyle({ writingDirection: 'rtl' });
    expect(intro.props.style).not.toHaveProperty('letterSpacing');
  });

  // QA: the image is required but its label had no *, so it looked optional
  it('marks what it requires with *, the image included; the rest has none', async () => {
    const { getByText } = await render(<SubmitVerificationScreen />);
    expect(getByText('رقم الرخصة *')).toBeTruthy();
    expect(getByText('صورة الرخصة *')).toBeTruthy();
    // A company's activity and the expiry date may be left empty
    expect(getByText('النشاط')).toBeTruthy();
    expect(getByText('تاريخ انتهاء')).toBeTruthy();
  });

  // QA: one digit and 50+ were accepted; owner: 5 to 10 digits
  it('«رقم الرخصة» takes 5 to 10 digits: shorter says why inline, longer stops at 10', async () => {
    const screen = await render(<SubmitVerificationScreen />);
    const field = () => screen.getByTestId('verification-license-number');

    await fireEvent.changeText(field(), '1'.repeat(50));
    expect(field().props.value).toBe('1111111111');
    // Arabic digits become western; letters and symbols are dropped
    await fireEvent.changeText(field(), '١٢٣-ab');
    expect(field().props.value).toBe('123');

    await pickFile(screen);
    await fireEvent.press(screen.getByTestId('verification-submit'));
    expect(
      screen.getByTestId('verification-license-number-error'),
    ).toHaveTextContent('رقم الرخصة يجب أن يكون من 5 إلى 10 أرقام');
    expect(verificationService.submit).not.toHaveBeenCalled();

    await fireEvent.changeText(field(), '12345');
    expect(screen.queryByTestId('verification-license-number-error')).toBeNull();
  });

  it('needs the licence number and image, sends them, and goes back to say so', async () => {
    const screen = await render(<SubmitVerificationScreen />);

    await fireEvent.press(screen.getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'رقم الرخصة مطلوب');

    await fireEvent.changeText(
      screen.getByTestId('verification-license-number'),
      '6743963845',
    );
    await fireEvent.press(screen.getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'صورة الرخصة مطلوبة');

    await pickFile(screen);
    await fireEvent.press(screen.getByTestId('verification-submit'));

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(verificationService.submit).toHaveBeenCalledWith('company-1', {
      licenseNumber: '6743963845',
      licenseActivity: undefined,
      licenseExpiry: undefined,
      licenseExpiryDate: null,
      file: expect.objectContaining({ uri: 'file://license.jpg' }),
    });
    // The More tab shows «تم إرسال طلبك بنجاح» once
    expect(consumeVerificationSent()).toBe(true);
    expect(consumeVerificationSent()).toBe(false);
  });

  // Back on the More tab after sending
  it('the card shows «تم إرسال طلبك بنجاح» when the page sent one', async () => {
    // Focus comes after the first render, as on a device
    const focus = jest.requireMock('expo-router').useFocusEffect as jest.Mock;
    focus.mockImplementation((effect: () => void) =>
      jest.requireActual('react').useEffect(effect, []),
    );
    markVerificationSent();
    mockUseVerification.mockReturnValue(hook({ state: 'pending' }));

    await render(<CompanyVerificationAction />);

    expect(present).toHaveBeenCalled();
    focus.mockReset();
  });
});

// QA: a company could ask to be verified under another specialty
describe('«تقديم طلب توثيق» with a registered specialty', () => {
  afterEach(() => {
    mockState.specialty = null;
  });

  it('shows it fixed, with no list to pick from, and sends it', async () => {
    mockState.specialty = 'مقاولات';
    mockUseVerification.mockReturnValue(hook({ state: 'none' }));
    const screen = await render(<SubmitVerificationScreen />);

    expect(screen.getByTestId('verification-specialty-locked')).toBeTruthy();
    expect(screen.getByText('مقاولات')).toBeTruthy();
    expect(screen.queryByTestId('verification-activity')).toBeNull();

    await fireEvent.changeText(
      screen.getByTestId('verification-license-number'),
      '6743963845',
    );
    await fireEvent.press(screen.getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(screen.getByTestId('verification-replace-file')).toBeTruthy(),
    );
    await fireEvent.press(screen.getByTestId('verification-submit'));

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(verificationService.submit).toHaveBeenLastCalledWith(
      'company-1',
      expect.objectContaining({ licenseActivity: 'مقاولات' }),
    );
  });
});

// «تحديث البيانات» (Figma 10541:181415)
describe('the renewal form', () => {
  beforeEach(() => {
    mockState.mode = 'renew';
    mockUseVerification.mockReturnValue(
      hook({
        state: 'renewal-due',
        data: mine({
          isVerified: true,
          renewalDue: true,
          license: {
            licenseNumber: '6743963845',
            licenseActivity: 'ديكور',
            licenseExpiry: '15 ابريل 2027',
            licenseExpiresAt: '2027-04-15T00:00:00.000Z',
          },
        }),
      }),
    );
  });
  afterEach(() => {
    mockState.mode = undefined;
  });

  it('shows النشاط and the number locked, and asks for the new expiry', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <SubmitVerificationScreen />,
    );
    expect(getByText(/اقترب موعد انتهاء رخصة شركتك/)).toBeTruthy();
    expect(getByTestId('verification-activity-locked-value')).toHaveTextContent(
      'ديكور',
    );
    expect(
      getByTestId('verification-license-number-locked'),
    ).toHaveTextContent('6743963845');
    expect(queryByTestId('verification-license-number')).toBeNull();
    // The expiry is required; the image is not
    expect(getByText('تاريخ انتهاء *')).toBeTruthy();
    expect(getByText('صورة الرخصة')).toBeTruthy();

    await fireEvent.press(getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'اختر تاريخ الانتهاء الجديد');
    expect(verificationService.submit).not.toHaveBeenCalled();
  });
});

// QA: an office got the contractors' النشاط list (تشطيبات، بناء…); it ticks
// its own three activities instead
describe("an office's النشاط", () => {
  beforeEach(() => {
    mockState.type = 'OFFICE';
  });
  afterEach(() => {
    mockState.type = 'COMPANY';
  });

  // Figma 11312:200447 / 11313:200628: a dropdown of checkboxes
  it('ticks the three activities in a dropdown, not the contractors’ list', async () => {
    mockUseVerification.mockReturnValue(hook({ identityId: 'office-1' }));
    const { getByTestId, queryByTestId } = await render(
      <SubmitVerificationScreen />,
    );
    expect(getByTestId('verification-activities-value')).toHaveTextContent(
      'اختر نشاط المكتب',
    );
    expect(queryByTestId('office-activity-تقييم عقاري')).toBeNull();

    await fireEvent.press(getByTestId('verification-activities'));
    expect(getByTestId('office-activity-إدارة أملاك الغير')).toBeTruthy();
    expect(getByTestId('office-activity-بيع وشراء وتأجير')).toBeTruthy();
    expect(getByTestId('office-activity-تقييم عقاري')).toBeTruthy();
    expect(queryByTestId('verification-activity')).toBeNull();
  });

  it('needs one, then sends the ticked ones', async () => {
    mockUseVerification.mockReturnValue(hook({ identityId: 'office-1' }));
    const { getByTestId } = await render(<SubmitVerificationScreen />);
    await fireEvent.press(getByTestId('verification-submit'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', 'اختر نشاط المكتب');

    await fireEvent.press(getByTestId('verification-activities'));
    await fireEvent.press(getByTestId('office-activity-تقييم عقاري'));
    await fireEvent.press(getByTestId('office-activity-إدارة أملاك الغير'));
    expect(getByTestId('office-activity-تقييم عقاري').props.accessibilityState).toEqual(
      expect.objectContaining({ checked: true }),
    );
    // The closed field reads them «، »-joined, in the list's order
    expect(getByTestId('verification-activities-value')).toHaveTextContent(
      'إدارة أملاك الغير، تقييم عقاري',
    );
    await fireEvent.changeText(getByTestId('verification-license-number'), '123456');
    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-replace-file')).toBeTruthy(),
    );
    await fireEvent.press(getByTestId('verification-submit'));

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(verificationService.submit).toHaveBeenLastCalledWith(
      'office-1',
      expect.objectContaining({ licenseActivity: 'إدارة أملاك الغير، تقييم عقاري' }),
    );
  });
});
