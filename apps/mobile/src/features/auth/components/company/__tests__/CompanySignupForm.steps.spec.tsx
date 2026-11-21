// Owner: the company's first step was the name alone, and its last one
// «التخصص» alone. A company now has two steps; an office keeps three.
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

const renderForm = (type: 'company' | 'office') =>
  render(
    <CompanySignupForm
      type={type}
      onSubmit={jest.fn().mockResolvedValue(true)}
      logoFile={null}
      pickLogo={jest.fn()}
      includeAccountFields={false}
    />,
  );

describe('CompanySignupForm steps', () => {
  it('a company: name and «التخصص» on step 1 of 2, then its details', async () => {
    const screen = await renderForm('company');
    expect(screen.getByText('خطوة 1/2')).toBeTruthy();
    expect(screen.getByText(/اسم الشركة/)).toBeTruthy();
    expect(screen.getByTestId('signup-specialty')).toBeTruthy();

    // Not on without a specialty
    await act(async () =>
      fireEvent.changeText(screen.getByPlaceholderText('البنيان للمقاولات'), 'البنيان'),
    );
    await act(async () => fireEvent.press(screen.getByText('التالي')));
    expect(screen.getByText('خطوة 1/2')).toBeTruthy();
    expect(screen.getByText('التخصص مطلوب')).toBeTruthy();

    await act(async () => fireEvent.press(screen.getByTestId('signup-specialty')));
    expect(mockPresent).toHaveBeenCalled();
    await act(async () => fireEvent.press(screen.getByTestId('pick-specialty')));
    await act(async () => fireEvent.press(screen.getByText('التالي')));

    expect(screen.getByText('خطوة 2/2')).toBeTruthy();
    expect(screen.getByText('إضافة الهوية')).toBeTruthy();
    expect(screen.queryByText('التالي')).toBeNull();
  });

  // Owner: an office is verified like a company: its licence comes with
  // «طلب التوثيق», so it signs up in two steps too
  it('an office has two steps too, without «التخصص» or a licence', async () => {
    const screen = await renderForm('office');
    expect(screen.getByText('خطوة 1/2')).toBeTruthy();
    expect(screen.queryByTestId('signup-specialty')).toBeNull();
    await act(async () =>
      fireEvent.changeText(screen.getByPlaceholderText('البيان للمقاولة'), 'البيان'),
    );
    await act(async () => fireEvent.press(screen.getByText('التالي')));
    expect(screen.getByText('خطوة 2/2')).toBeTruthy();
    expect(screen.getByText('إضافة الهوية')).toBeTruthy();
    expect(screen.queryByText('رقم الرخصة')).toBeNull();
  });
});
