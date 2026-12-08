// First: its jest.mock calls must run before the modules they replace
// load (imports are lazy under jest-expo, a side-effect import is not)
import './verification.mocks';

import { fireEvent, render } from '@testing-library/react-native';

import CompanyVerificationAction from '../CompanyVerificationAction';
import {
  hook,
  mockState,
  mockUseVerification,
  request,
  router,
} from './verification.mocks';

describe('the card button', () => {
  it.each([
    ['none', 'طلب توثيق'],
    ['pending', 'طلبك قيد المراجعة'],
    ['changes-requested', 'استكمال البيانات'],
    ['verified', 'حساب موثق'],
    ['renewal-due', 'تحديث البيانات'],
  ])('%s shows «%s»', async (state, label) => {
    mockUseVerification.mockReturnValue(hook({ state, request: request() }));
    const { getByTestId } = await render(<CompanyVerificationAction />);
    expect(getByTestId(`verification-button-${state}`)).toHaveTextContent(
      label,
    );
  });

  it('«طلب توثيق» opens the form page', async () => {
    mockUseVerification.mockReturnValue(hook({ state: 'none' }));
    const { getByTestId } = await render(<CompanyVerificationAction />);
    await fireEvent.press(getByTestId('verification-button-none'));
    expect(router.push).toHaveBeenCalledWith('/company-verification-submit');
  });

  it('«تحديث البيانات» opens the renewal form', async () => {
    mockUseVerification.mockReturnValue(hook({ state: 'renewal-due' }));
    const { getByTestId } = await render(<CompanyVerificationAction />);
    await fireEvent.press(getByTestId('verification-button-renewal-due'));
    expect(router.push).toHaveBeenCalledWith(
      '/company-verification-submit?mode=renew',
    );
  });

  // Figma 10665:35520: greyed, nothing to do
  it('«حساب موثق» is shown greyed and does nothing', async () => {
    mockUseVerification.mockReturnValue(hook({ state: 'verified' }));
    const { getByTestId } = await render(<CompanyVerificationAction />);
    const button = getByTestId('verification-button-verified');
    expect(button.props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true }),
    );
    await fireEvent.press(button);
    expect(router.push).not.toHaveBeenCalled();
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
    mockState.type = 'OFFICE';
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
    mockState.type = 'COMPANY';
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

// Figma 10541:181051: a page now, not a sheet
