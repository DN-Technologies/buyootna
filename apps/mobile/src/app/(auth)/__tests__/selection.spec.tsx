import { fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';

import AccountTypeSelectionScreen from '../selection';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
}));

let mockFlags: Record<string, boolean> = {};
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => mockFlags[key] === true,
}));

describe('«إنشاء حساب» › account type', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFlags = {};
  });

  // «مقدم خدمة فردي»: behind the individual-providers flag
  it('shows no provider card while the flag is off', async () => {
    const { queryByText } = await render(<AccountTypeSelectionScreen />);
    expect(queryByText('مقدم خدمة فردي')).toBeNull();
  });

  it('with the flag on, مقدم خدمة فردي opens the phone sign-up for a provider', async () => {
    mockFlags = { 'individual-providers': true };
    const { getByText } = await render(<AccountTypeSelectionScreen />);
    expect(
      getByText('للفنيين والحرفيين المستقلين (كهربائي، سباك، نجار وغيرها)'),
    ).toBeTruthy();
    await fireEvent.press(getByText('مقدم خدمة فردي'));
    await fireEvent.press(getByText('بدء التسجيل'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(auth)/individual-auth',
      params: { mode: 'signup', as: 'provider' },
    });
  });

  // QA: شركة opened تسجيل الدخول instead of the company sign-up
  it('شركة opens the company sign-up', async () => {
    const { getByText } = await render(<AccountTypeSelectionScreen />);
    await fireEvent.press(getByText('شركة'));
    await fireEvent.press(getByText('بدء التسجيل'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(auth)/business-auth',
      params: { type: 'company', mode: 'signup' },
    });
  });

  // Owner: offices sign up again (verified like a company)
  it('مكتب عقاري opens the office sign-up', async () => {
    const { getByText } = await render(<AccountTypeSelectionScreen />);
    await fireEvent.press(getByText('مكتب عقاري'));
    await fireEvent.press(getByText('بدء التسجيل'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(auth)/business-auth',
      params: { type: 'office', mode: 'signup' },
    });
  });

  it('فرد opens the individual sign-up', async () => {
    const { getByText } = await render(<AccountTypeSelectionScreen />);
    await fireEvent.press(getByText('فرد'));
    await fireEvent.press(getByText('بدء التسجيل'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/(auth)/individual-auth',
      params: { mode: 'signup' },
    });
  });

  // QA: «إنشاء حساب» then continuing as guest, repeated
  it('«تخطي والمتابعة كزائر» goes back where the guest came from', async () => {
    const { getByText } = await render(<AccountTypeSelectionScreen />);
    await fireEvent.press(getByText('تخطي والمتابعة كزائر'));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('as the first screen, it opens the guest home', async () => {
    (router.canGoBack as jest.Mock).mockReturnValueOnce(false);
    const { getByText } = await render(<AccountTypeSelectionScreen />);
    await fireEvent.press(getByText('تخطي والمتابعة كزائر'));
    expect(router.replace).toHaveBeenCalledWith('/(individual)/home');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('the back arrow goes back, or to the guest home with nothing under it', async () => {
    const { getByTestId } = await render(<AccountTypeSelectionScreen />);
    await fireEvent.press(getByTestId('selection-back-button'));
    expect(router.back).toHaveBeenCalledTimes(1);

    (router.canGoBack as jest.Mock).mockReturnValueOnce(false);
    await fireEvent.press(getByTestId('selection-back-button'));
    expect(router.replace).toHaveBeenCalledWith('/(individual)/home');
  });
});
