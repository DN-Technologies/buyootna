// First: its jest.mock calls must run before the modules they replace
// load (imports are lazy under jest-expo, a side-effect import is not)
import './verification.mocks';

import { fireEvent, render, waitFor } from '@testing-library/react-native';

import CompleteVerificationScreen from '../CompleteVerificationScreen';
import { verificationService } from '../verification.service';
import {
  hook,
  mockState,
  mockUseVerification,
  present,
  request,
  showAlert,
} from './verification.mocks';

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
    // Figma 10541:180969: the amber line under the warning mark
    expect(getByTestId('verification-intro')).toHaveTextContent(
      'بعد مراجعة طلبك، نحتاج إلى تحديث البيانات التالية لاستكمال عملية التوثيق.',
    );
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
        licenseExpiryDate: undefined,
        file: undefined,
      }),
    );
    expect(present).toHaveBeenCalled();
  });

  // Figma 10541:181077 → 10541:181198
  it('sent back for its image: the drop zone, then the file and «استبدال صورة الرخصة»', async () => {
    mockUseVerification.mockReturnValue(
      hook({
        state: 'changes-requested',
        request: request({
          status: 'CHANGES_REQUESTED',
          issues: { licenseFile: 'الصورة غير واضحة' },
        }),
      }),
    );
    const { getByTestId, queryByTestId } = await render(
      <CompleteVerificationScreen />,
    );
    expect(queryByTestId('verification-replace-file')).toBeNull();

    await fireEvent.press(getByTestId('verification-license-file'));
    await waitFor(() =>
      expect(getByTestId('verification-replace-file')).toHaveTextContent(
        'استبدال صورة الرخصة',
      ),
    );
    expect(queryByTestId('verification-license-file')).toBeNull();

    await fireEvent.press(getByTestId('verification-resubmit'));
    await waitFor(() =>
      expect(verificationService.resubmit).toHaveBeenCalledWith(
        'company-1',
        expect.objectContaining({
          file: expect.objectContaining({ uri: 'file://license.jpg' }),
        }),
      ),
    );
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
    await fireEvent.press(getByTestId('verification-activities'));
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
