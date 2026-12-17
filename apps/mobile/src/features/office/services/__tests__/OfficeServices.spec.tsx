// QA (High): an office's المزيد › الخدمات opened the add form; «ادارة الخدمات»
// and a service's own page didn't exist
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { type OfficeService, officeService } from '@/shared/api/office.service';
import { showAlert } from '@/shared/utils/alert';

import OfficeEditServiceScreen from '../OfficeEditServiceScreen';
import OfficeServiceDetailScreen from '../OfficeServiceDetailScreen';
import { activeServicesLabel } from '../officeServices.utils';
import OfficeServicesScreen from '../OfficeServicesScreen';

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
  useLocalSearchParams: () => ({ id: 's1' }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (s: object) => unknown) =>
    select({ activeIdentity: { id: 'office-1', type: 'OFFICE' } }),
}));
jest.mock('@/shared/api/office.service', () => ({
  officeService: {
    listServices: jest.fn(),
    updateService: jest.fn(),
    setAllServicesHidden: jest.fn(),
    deleteService: jest.fn(),
    deleteAllServices: jest.fn(),
  },
}));
// The confirm sheets, always rendered: pressing one confirms it
jest.mock('../ServiceConfirmSheet', () => {
  const RN = jest.requireActual('react-native');
  const { forwardRef } = jest.requireActual('react');
  return forwardRef(function MockConfirm(
    props: { confirm: { kind: string }; onConfirm: () => void },
    _ref: unknown,
  ) {
    return (
      <RN.TouchableOpacity
        testID={`confirm-${props.confirm.kind}`}
        onPress={props.onConfirm}
      />
    );
  });
});

const api = officeService as jest.Mocked<typeof officeService>;
const service = (over: Partial<OfficeService> = {}): OfficeService => ({
  id: 's1',
  type: 'البحث عن عقار للايجار',
  title: 'ايجار',
  description: 'وصف',
  isHidden: false,
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

const show = async (screenEl: React.ReactElement, services: OfficeService[]) => {
  api.listServices.mockResolvedValue(services);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>{screenEl}</QueryClientProvider>,
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};
const press = (id: string) =>
  act(async () => {
    fireEvent.press(screen.getByTestId(id));
  });

beforeEach(() => jest.clearAllMocks());

describe('ادارة الخدمات', () => {
  it('no service yet: «اضافة خدمة» opens the form', async () => {
    await show(<OfficeServicesScreen />, []);
    expect(screen.getByText('ابدأ بإضافة خدماتك العقارية')).toBeTruthy();
    expect(screen.queryByTestId('office-services-menu-button')).toBeNull();
    await press('office-services-empty-action');
    expect(mockPush).toHaveBeenCalledWith('/(office)/(more)/office-new-service');
  });

  it('a card shows the service, and counts only the visible ones', async () => {
    await show(<OfficeServicesScreen />, [
      service(),
      service({ id: 's2', title: 'بدل', isHidden: true }),
    ]);
    expect(screen.getByText('1 خدمة نشطة')).toBeTruthy();
    expect(screen.getByText('بدل')).toBeTruthy();
    await press('office-service-manage-s1');
    expect(mockPush).toHaveBeenCalledWith('/(office)/(more)/office-service/s1');
  });

  it('the switch hides the service and shows what the API answers', async () => {
    api.updateService.mockResolvedValue([service({ isHidden: true })]);
    await show(<OfficeServicesScreen />, [service()]);
    await press('office-service-switch-s1');
    expect(api.updateService).toHaveBeenCalledWith('s1', { isHidden: true });
    expect(screen.getByText('لا توجد خدمات نشطة')).toBeTruthy();
    // All hidden: the action is to show them again
    expect(screen.getByText('اظهار جميع الخدمات')).toBeTruthy();
  });

  it('a failed change is told, and the switch stays as it was', async () => {
    api.updateService.mockRejectedValue(new Error('offline'));
    await show(<OfficeServicesScreen />, [service()]);
    await press('office-service-switch-s1');
    expect(showAlert).toHaveBeenCalled();
    expect(screen.getByText('1 خدمة نشطة')).toBeTruthy();
  });

  it('hide all and delete all wait for the confirmation', async () => {
    api.setAllServicesHidden.mockResolvedValue([service({ isHidden: true })]);
    api.deleteAllServices.mockResolvedValue([]);
    await show(<OfficeServicesScreen />, [service()]);
    await press('office-services-visibility');
    await press('office-services-delete-all');
    expect(api.setAllServicesHidden).not.toHaveBeenCalled();
    expect(api.deleteAllServices).not.toHaveBeenCalled();

    await press('confirm-hideAll');
    expect(api.setAllServicesHidden).toHaveBeenCalledWith(true);
    await press('confirm-deleteAll');
    expect(screen.getByTestId('office-services-empty')).toBeTruthy();
  });

  it('a failed load offers a retry, not the empty state', async () => {
    api.listServices.mockRejectedValueOnce(new Error('offline'));
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    await render(
      <QueryClientProvider client={client}>
        <OfficeServicesScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByTestId('office-services-retry')).toBeTruthy();
    expect(screen.queryByTestId('office-services-empty')).toBeNull();
  });

  it.each([
    [1, '1 خدمة نشطة'],
    [2, 'خدمتان نشطتان'],
    [3, '3 خدمات نشطة'],
    [11, '11 خدمة نشطة'],
  ])('%i: «%s»', (count, label) => {
    expect(activeServicesLabel(count)).toBe(label);
  });
});

describe('a service’s page', () => {
  it('«حذف» deletes after the confirmation, then goes back', async () => {
    api.deleteService.mockResolvedValue([]);
    await show(<OfficeServiceDetailScreen />, [service()]);
    expect(screen.getByText('خدمة ايجار')).toBeTruthy();
    await press('office-service-delete');
    expect(api.deleteService).not.toHaveBeenCalled();
    await press('confirm-delete');
    expect(api.deleteService).toHaveBeenCalledWith('s1');
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('a delete that fails stays on the page', async () => {
    api.deleteService.mockRejectedValue(new Error('offline'));
    await show(<OfficeServiceDetailScreen />, [service()]);
    await press('confirm-delete');
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('«تعديل» opens the edit form', async () => {
    await show(<OfficeServiceDetailScreen />, [service()]);
    await press('office-service-edit');
    expect(mockPush).toHaveBeenCalledWith('/(office)/(more)/office-edit-service/s1');
  });
});

describe('تعديل الخدمة', () => {
  const save = () => screen.getByTestId('company-submit');

  it('saves the name and description, once something changed', async () => {
    api.updateService.mockResolvedValue([service({ title: 'جديد' })]);
    await show(<OfficeEditServiceScreen />, [service()]);
    expect(save().props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId('office-service-title'), ' جديد ');
    await press('company-submit');
    expect(api.updateService).toHaveBeenCalledWith('s1', {
      title: 'جديد',
      description: 'وصف',
    });
    expect(mockBack).toHaveBeenCalled();
  });

  it("can't be saved without a description", async () => {
    await show(<OfficeEditServiceScreen />, [service()]);
    await fireEvent.changeText(screen.getByTestId('office-service-description'), ' ');
    expect(save().props.accessibilityState.disabled).toBe(true);
  });
});
