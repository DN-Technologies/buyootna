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
// «عرض الخدمة» closes the form, then opens the profile (see
// view-service-back.navigation.spec.tsx for the real router)
const mockShowProfile = jest.fn();
jest.mock('../showOfficeProfile', () => ({
  showOfficeProfileAfterService: (id: string) => mockShowProfile(id),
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

const TYPE = 'البحث عن طلبات للبدل';

// Fills the form with a valid service
const fill = async (description = 'نطابق طلبات البدل ') => {
  await fireEvent.press(screen.getByTestId('office-service-type'));
  await fireEvent.press(screen.getByTestId(`office-service-type-${TYPE}`));
  await fireEvent.changeText(screen.getByTestId('office-service-title'), ' طلب تنسيق وتبادل عقاري');
  await fireEvent.changeText(screen.getByTestId('office-service-description'), description);
};

describe('«إضافة خدمة» (Figma 11104:91584 / 11104:54723)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('needs a type, a title and a description', async () => {
    await render(<OfficeAddServiceScreen />);
    const submit = () => screen.getByTestId('office-service-submit');
    expect(submit().props.accessibilityState.disabled).toBe(true);

    // The three types (Figma 11104:54774)
    await fireEvent.press(screen.getByTestId('office-service-type'));
    expect(screen.getByText('البحث عن عقار للايجار')).toBeTruthy();
    expect(screen.getByText('البحث عن عقار للشراء')).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`office-service-type-${TYPE}`));
    expect(screen.getByTestId('office-service-type-value').props.children).toBe(TYPE);

    await fireEvent.changeText(screen.getByTestId('office-service-title'), 'طلب تنسيق وتبادل عقاري');
    expect(submit().props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('office-service-description'), 'نطابق طلبات البدل');
    expect(submit().props.accessibilityState.disabled).toBe(false);
    expect(screen.getByText('إضافة الخدمة')).toBeTruthy();
  });

  // Owner: no «معاينة الخدمة» step any more (Figma 11104:54723)
  it('adds the service straight away, then «تمت إضافة الخدمة بنجاح!»', async () => {
    (officeService.createService as jest.Mock).mockResolvedValue({ id: 's1' });
    await render(<OfficeAddServiceScreen />);
    await fill();

    await act(async () => fireEvent.press(screen.getByTestId('office-service-submit')));

    expect(officeService.createService).toHaveBeenCalledWith({
      type: TYPE,
      title: 'طلب تنسيق وتبادل عقاري',
      description: 'نطابق طلبات البدل',
    });
    expect(mockPush).not.toHaveBeenCalled();
    expect(presentSheet).toHaveBeenCalled();
    expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['officeHome'] });
    expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['office', 'office-1'] });
    // Added: no second add
    expect(screen.queryByTestId('office-service-submit')).toBeNull();

    await fireEvent.press(screen.getByText('عرض الخدمة'));
    expect(mockShowProfile).toHaveBeenCalledWith('office-1');
    expect(mockReplace).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('العودة للرئيسية'));
    expect(resetToIdentityHome).toHaveBeenCalledWith('OFFICE');
  });

  it('a second tap while saving adds it once', async () => {
    let finish: (v: unknown) => void = () => undefined;
    (officeService.createService as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await render(<OfficeAddServiceScreen />);
    await fill();
    await act(async () => {
      fireEvent.press(screen.getByTestId('office-service-submit'));
    });
    await act(async () => {
      fireEvent.press(screen.getByTestId('office-service-submit'));
    });
    await act(async () => finish({ id: 's1' }));
    expect(officeService.createService).toHaveBeenCalledTimes(1);
  });

  it("shows the server's reason when it can't be added, and keeps the form", async () => {
    (officeService.createService as jest.Mock).mockRejectedValue({
      response: { data: { message: 'هذه الخدمة مضافة مسبقاً' } },
    });
    await render(<OfficeAddServiceScreen />);
    await fill();
    await act(async () => fireEvent.press(screen.getByTestId('office-service-submit')));
    expect(showAlert).toHaveBeenCalledWith('خطأ', 'هذه الخدمة مضافة مسبقاً');
    expect(presentSheet).not.toHaveBeenCalled();
    expect(screen.getByTestId('office-service-submit')).toBeTruthy();
    expect(screen.getByTestId('office-service-title').props.value).toBe(' طلب تنسيق وتبادل عقاري');
  });

  it('keeps the description to 100 letters', async () => {
    await render(<OfficeAddServiceScreen />);
    await fireEvent.changeText(screen.getByTestId('office-service-description'), 'ا'.repeat(130));
    expect(screen.getByTestId('office-service-description').props.value).toHaveLength(100);
    expect(screen.getByText('يجب أن لا يتخطى الوصف 100 حرف.')).toBeTruthy();
  });
});
