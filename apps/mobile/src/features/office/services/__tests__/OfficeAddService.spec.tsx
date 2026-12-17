import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { officeService } from '@/shared/api/office.service';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { showAlert } from '@/shared/utils/alert';
import { presentSheet } from '@/shared/utils/presentSheet';

import OfficeAddServiceScreen from '../OfficeAddServiceScreen';

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
}));
const mockInvalidate = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
// The success sheet: its buttons, always rendered
jest.mock('@/features/company/components/CompanySuccessSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  return forwardRef(function MockSuccess(
    props: {
      title: string;
      primaryLabel: string;
      onPrimary: () => void;
      secondaryLabel: string;
      onSecondary: () => void;
    },
    _ref: unknown,
  ) {
    return (
      <RN.View>
        <RN.Text>{props.title}</RN.Text>
        <RN.TouchableOpacity onPress={props.onPrimary}>
          <RN.Text>{props.primaryLabel}</RN.Text>
        </RN.TouchableOpacity>
        <RN.TouchableOpacity onPress={props.onSecondary}>
          <RN.Text>{props.secondaryLabel}</RN.Text>
        </RN.TouchableOpacity>
      </RN.View>
    );
  });
});
jest.mock('@/shared/api/office.service', () => ({
  ...jest.requireActual('@/shared/api/office.service'),
  officeService: { createService: jest.fn() },
}));
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/navigation/getIdentityHomeRoute', () => ({
  resetToIdentityHome: jest.fn(),
}));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: object) => unknown) =>
    select({ activeIdentity: { id: 'office-1', type: 'OFFICE' } }),
}));

const TYPE = 'البحث عن عقار للبدل';

const disabled = () =>
  screen.getByTestId('company-submit').props.accessibilityState?.disabled;

const pickType = async () => {
  await fireEvent.press(screen.getByTestId('office-service-type'));
  await fireEvent.press(screen.getByTestId(`office-service-type-${TYPE}`));
};
const type = (field: string, value: string) =>
  fireEvent.changeText(screen.getByTestId(`office-service-${field}`), value);
const submit = () =>
  act(async () => {
    fireEvent.press(screen.getByTestId('company-submit'));
  });

describe('«اضافة خدمة» (Figma 11120:180106)', () => {
  beforeEach(() => jest.clearAllMocks());

  // QA: the list of types wasn't the design's
  it("offers the office's three types", async () => {
    await render(<OfficeAddServiceScreen />);
    await fireEvent.press(screen.getByTestId('office-service-type'));
    for (const name of [
      'البحث عن عقار للايجار',
      'البحث عن عقار للبيع',
      'البحث عن عقار للبدل',
    ]) {
      expect(screen.getByText(name)).toBeTruthy();
    }
  });

  it('needs a type and a description', async () => {
    await render(<OfficeAddServiceScreen />);
    expect(disabled()).toBe(true);
    await pickType();
    expect(disabled()).toBe(true);
    await type('description', 'نطابق طلبات البدل');
    expect(disabled()).toBe(false);
  });

  it('publishes it, empties the form, and offers another', async () => {
    (officeService.createService as jest.Mock).mockResolvedValue({ id: 's1' });
    await render(<OfficeAddServiceScreen />);
    await pickType();
    await type('title', ' طلب تنسيق ');
    await type('description', 'نطابق طلبات البدل ');
    await submit();

    expect(officeService.createService).toHaveBeenCalledWith({
      type: TYPE,
      title: 'طلب تنسيق',
      description: 'نطابق طلبات البدل',
    });
    expect(presentSheet).toHaveBeenCalled();
    for (const key of ['officeServices', 'office']) {
      expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: [key, 'office-1'] });
    }
    expect(screen.getByTestId('office-service-title').props.value).toBe('');
    expect(disabled()).toBe(true);
    expect(screen.getByText('إضافة خدمة أخرى')).toBeTruthy();
    await fireEvent.press(screen.getByText('العودة للرئيسية'));
    expect(resetToIdentityHome).toHaveBeenCalledWith('OFFICE');
  });

  it('without a name it goes by its type', async () => {
    (officeService.createService as jest.Mock).mockResolvedValue({ id: 's1' });
    await render(<OfficeAddServiceScreen />);
    await pickType();
    await type('description', 'وصف');
    await submit();
    expect(officeService.createService).toHaveBeenCalledWith(
      expect.objectContaining({ title: TYPE }),
    );
  });

  it("shows the server's reason when it can't be added, and keeps the form", async () => {
    (officeService.createService as jest.Mock).mockRejectedValue({
      response: { data: { message: 'هذه الخدمة مضافة مسبقاً' } },
    });
    await render(<OfficeAddServiceScreen />);
    await pickType();
    await type('description', 'وصف');
    await submit();
    expect(showAlert).toHaveBeenCalledWith('خطأ', 'هذه الخدمة مضافة مسبقاً');
    expect(presentSheet).not.toHaveBeenCalled();
    expect(screen.getByTestId('office-service-description').props.value).toBe('وصف');
  });
});
