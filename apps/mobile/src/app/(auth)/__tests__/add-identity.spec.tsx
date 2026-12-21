import { fireEvent, render } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

// The account already has an individual persona
jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({
    canCreateIdentity: (type: string) => type !== 'INDIVIDUAL',
  }),
}));

let mockFlags: Record<string, boolean> = {};
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => mockFlags[key] === true,
}));

jest.mock('@/assets/icons/account', () => ({
  CompanyIcon: () => null,
  IndividualIcon: () => null,
  OwnerIcon: () => null,
}));

// The flag is read when the screen module loads
// eslint-disable-next-line @typescript-eslint/no-require-imports -- must load after the flag is set
const AddIdentityScreen = require('../add-identity').default;

describe('AddIdentityScreen', () => {
  it('offers company and office next to the existing individual account', async () => {
    const { getByText } = await render(<AddIdentityScreen />);
    expect(getByText('حساب فردي')).toBeTruthy();
    expect(getByText('موجود')).toBeTruthy();
    expect(getByText('حساب شركة')).toBeTruthy();
    expect(getByText('حساب مكتب')).toBeTruthy();
  });

  it('offers مقدم خدمة فردي only with the individual-providers flag on', async () => {
    mockFlags = {};
    const off = await render(<AddIdentityScreen />);
    expect(off.queryByText('مقدم خدمة فردي')).toBeNull();
    off.unmount();

    mockFlags = { 'individual-providers': true };
    const { getByText } = await render(<AddIdentityScreen />);
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- the mocked router
    const { router } = require('expo-router');
    await fireEvent.press(getByText('مقدم خدمة فردي'));
    expect(router.push).toHaveBeenCalledWith('/(provider)/provider-signup');
  });
});
