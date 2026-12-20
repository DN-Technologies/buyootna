// Owner QA: «الخدمات» was typed by hand when signing a company up; it is now
// ticked from the chosen «التخصص»'s list
import { act, fireEvent, render } from '@testing-library/react-native';

import { listedTypes, SERVICE_CATALOG } from '@/shared/data/serviceCatalog';

import { CompanySignupForm } from '../CompanySignupForm';

const mockPresentSpecialty = jest.fn();
const mockPresentServices = jest.fn();
jest.mock('@/shared/components/map/MapPickerModal', () => () => null);
jest.mock('@/shared/components/feedback/SuccessBottomSheet', () => () => null);
jest.mock('@/shared/utils/presentSheet', () => ({
  presentSheet: () => mockPresentServices(),
}));
jest.mock('@/shared/components/feedback/SelectionBottomSheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  return forwardRef(function MockSheet(props: any, ref: unknown) {
    useImperativeHandle(ref, () => ({ present: mockPresentSpecialty, dismiss: jest.fn() }));
    if (props.title !== 'اختر التخصص') return null;
    return props.options.map((o: string) => (
      <RN.Text key={o} testID={`specialty-${o}`} onPress={() => props.onSelect(o)} />
    ));
  });
});
jest.mock('@gorhom/bottom-sheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  const Pass = forwardRef(function Pass({ children, footerComponent }: any, _ref: unknown) {
    return (
      <RN.View>
        {children}
        {footerComponent?.({})}
      </RN.View>
    );
  });
  return {
    BottomSheetModal: Pass,
    BottomSheetScrollView: Pass,
    BottomSheetFooter: Pass,
    BottomSheetBackdrop: () => null,
    BottomSheetTextInput: RN.TextInput,
  };
});

const FIRST = 'مكافحة الحشرات';
const OTHER = 'المسابح';
const PLACEHOLDER = 'اختر من تصميم داخلي،تنفيذ،صيانة،إشراف';

describe('company sign-up «الخدمات»', () => {
  beforeEach(() => jest.clearAllMocks());

  const open = async (type: 'company' | 'office' = 'company') => {
    const s = await render(
      <CompanySignupForm
        type={type}
        onSubmit={jest.fn()}
        logoFile={null}
        pickLogo={jest.fn()}
        includeAccountFields={false}
      />,
    );
    const press = (id: string) => act(async () => fireEvent.press(s.getByTestId(id)));
    const value = () => s.getByPlaceholderText(PLACEHOLDER).props.value;
    return { s, press, value };
  };

  it('asks for the specialty first', async () => {
    const { press } = await open();
    await press('signup-services');
    expect(mockPresentSpecialty).toHaveBeenCalled();
    expect(mockPresentServices).not.toHaveBeenCalled();
  });

  it("lists the specialty's services and fills the field with the ticked ones", async () => {
    const { s, press, value } = await open();
    await press(`specialty-${FIRST}`);
    await press('signup-services');
    expect(mockPresentServices).toHaveBeenCalled();
    const [a, b] = listedTypes(FIRST);
    for (const type of listedTypes(FIRST)) {
      expect(s.getByTestId(`sub-service-option-${type}`)).toBeTruthy();
    }
    await press(`sub-service-option-${a}`);
    await press(`sub-service-option-${b}`);
    await press('sub-service-picker-add');
    expect(value()).toBe(`${a}، ${b}`);
  });

  it('«الكل» fills in every service; «اخرى» goes by its own name', async () => {
    const { s, press, value } = await open();
    await press(`specialty-${FIRST}`);
    await press('signup-services');
    await press('sub-service-option-الكل');
    await press('sub-service-option-اخرى');
    expect(s.getByTestId('sub-service-picker-add')).toBeDisabled();
    await act(async () =>
      fireEvent.changeText(s.getByTestId('sub-service-picker-title'), 'تبخير، وتعقيم'),
    );
    await press('sub-service-picker-add');
    expect(value()).toBe([...listedTypes(FIRST), 'تبخير وتعقيم'].join('، '));
  });

  it('clears the services when the specialty changes, not when it is picked again', async () => {
    const { press, value } = await open();
    await press(`specialty-${FIRST}`);
    await press('signup-services');
    await press(`sub-service-option-${listedTypes(FIRST)[0]}`);
    await press('sub-service-picker-add');
    await press(`specialty-${FIRST}`);
    expect(value()).toBe(listedTypes(FIRST)[0]);
    await press(`specialty-${OTHER}`);
    expect(value()).toBeFalsy();
  });

  it('closing without «اضافة» changes nothing', async () => {
    const { s, press, value } = await open();
    const [a] = listedTypes(FIRST);
    await press(`specialty-${FIRST}`);
    await press('signup-services');
    await press(`sub-service-option-${a}`);
    await press('signup-services'); // opened again
    expect(value()).toBeFalsy();
    expect(s.getByTestId(`sub-service-option-${a}`).props.accessibilityState.checked).toBe(false);
  });

  // The API splits the text on commas
  it('no service in the catalogue has a comma in its name', () => {
    const names = SERVICE_CATALOG.flatMap((c) => c.types);
    expect(names.filter((name) => /[,،\n]/.test(name))).toEqual([]);
  });
});
