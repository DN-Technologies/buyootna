// Figma: a company signs up in two steps (the name and the account, then its
// details with «التخصص» first); adding a company to a logged-in account is
// one page; an office keeps two steps.
import { act, fireEvent, render } from '@testing-library/react-native';

import { CompanySignupForm } from '../CompanySignupForm';

jest.mock('@/shared/components/map/MapPickerModal', () => () => null);
jest.mock('@/shared/components/feedback/SuccessBottomSheet', () => () => null);
const mockPresent = jest.fn();
jest.mock('@/shared/components/feedback/SelectionBottomSheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  return forwardRef(function MockSheet(
    props: { title: string; options: string[]; onSelect: (v: string) => void },
    ref: unknown,
  ) {
    useImperativeHandle(ref, () => ({ present: mockPresent, dismiss: jest.fn() }));
    if (props.title !== 'اختر التخصص') return null;
    return (
      <RN.TouchableOpacity testID="pick-specialty" onPress={() => props.onSelect(props.options[0])}>
        <RN.Text>pick</RN.Text>
      </RN.TouchableOpacity>
    );
  });
});

const renderForm = (type: 'company' | 'office', includeAccountFields = false) =>
  render(
    <CompanySignupForm
      type={type}
      onSubmit={jest.fn().mockResolvedValue(true)}
      logoFile={null}
      pickLogo={jest.fn()}
      includeAccountFields={includeAccountFields}
    />,
  );

describe('CompanySignupForm steps', () => {
  // Figma 8782:31934 → 5550:132507
  it('a new company: the name and account (2/1), then its details with «التخصص» first (2/2)', async () => {
    const screen = await renderForm('company', true);
    expect(screen.getByText('خطوة 2/1')).toBeTruthy();
    expect(screen.getByText(/رقم الهاتف أو البريد الالكتروني/)).toBeTruthy();
    expect(screen.queryByTestId('signup-specialty')).toBeNull();
    expect(screen.queryByText('السابق')).toBeNull();

    await act(async () => fireEvent.changeText(screen.getByPlaceholderText('اسم الشركة'), 'البنيان'));
    await act(async () =>
      fireEvent.changeText(screen.getByTestId('company-signup-identifier-input'), 'a@b.com'),
    );
    for (const input of screen.getAllByPlaceholderText('**************')) {
      await act(async () => fireEvent.changeText(input, 'Secret123!'));
    }
    await act(async () => fireEvent.press(screen.getByText('التالي')));

    expect(screen.getByText('خطوة 2/2')).toBeTruthy();
    expect(screen.getByTestId('signup-specialty')).toBeTruthy();
    expect(screen.getByTestId('signup-service-areas')).toBeTruthy();
    expect(screen.getByText('إنشاء حساب')).toBeTruthy();
    expect(screen.getByText('السابق')).toBeTruthy();

    // «التخصص», «المقر الرئيسي» and «مناطق تقديم الخدمة» are required
    await act(async () => fireEvent.press(screen.getByText('إنشاء حساب')));
    expect(screen.getByText('التخصص مطلوب')).toBeTruthy();
    expect(screen.getByText('المقر الرئيسي مطلوب')).toBeTruthy();
    expect(screen.getByText('مناطق تقديم الخدمة مطلوبة')).toBeTruthy();

    await act(async () => fireEvent.press(screen.getByTestId('signup-specialty')));
    expect(mockPresent).toHaveBeenCalled();
    await act(async () => fireEvent.press(screen.getByTestId('pick-specialty')));
    expect(screen.queryByText('التخصص مطلوب')).toBeNull();

    await act(async () => fireEvent.press(screen.getByText('السابق')));
    expect(screen.getByText('خطوة 2/1')).toBeTruthy();
  });

  // Figma 8782:32221
  it('adding a company: one page, no steps, «إنشاء حساب»', async () => {
    const screen = await renderForm('company');
    expect(screen.queryByTestId('company-signup-progress')).toBeNull();
    expect(screen.getByText(/اسم الشركة/)).toBeTruthy();
    expect(screen.getByTestId('signup-specialty')).toBeTruthy();
    expect(screen.getByTestId('signup-hq-location')).toBeTruthy();
    expect(screen.getByPlaceholderText('اختر من تصميم داخلي،تنفيذ،صيانة،إشراف')).toBeTruthy();
    expect(screen.getByText('إنشاء حساب')).toBeTruthy();
    expect(screen.queryByText('التالي')).toBeNull();
    expect(screen.queryByText('السابق')).toBeNull();

    await act(async () => fireEvent.changeText(screen.getByPlaceholderText('اسم الشركة'), 'البنيان'));
    await act(async () => fireEvent.press(screen.getByText('إنشاء حساب')));
    expect(screen.getByText('المقر الرئيسي مطلوب')).toBeTruthy();
    // No * on «مناطق تقديم الخدمة» here
    expect(screen.queryByText('مناطق تقديم الخدمة مطلوبة')).toBeNull();
  });

  // Owner: an office is verified like a company: its licence comes with
  // «طلب التوثيق», so it signs up in two steps too
  it('an office has two steps, without «التخصص» or a licence', async () => {
    const screen = await renderForm('office');
    expect(screen.getByText('خطوة 2/1')).toBeTruthy();
    expect(screen.queryByTestId('signup-specialty')).toBeNull();
    await act(async () => fireEvent.changeText(screen.getByPlaceholderText('اسم المكتب'), 'البيان'));
    await act(async () => fireEvent.press(screen.getByText('التالي')));
    expect(screen.getByText('خطوة 2/2')).toBeTruthy();
    expect(screen.getByText('إضافة الهوية')).toBeTruthy();
    expect(screen.queryByText('رقم الرخصة')).toBeNull();
  });
});
