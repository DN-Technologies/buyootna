import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import apiClient from '@/shared/api/api';
import { useAlertStore } from '@/shared/store/useAlertStore';
import { useAuthStore } from '@/shared/store/useAuthStore';

import OfficeEditProfile from '../edit-profile/OfficeEditProfile';

// The map picker pulls in the native map, which Jest can't load
// Its props are kept so a test can "pick" a place
let mockMapProps: {
  onConfirm: (address: string, lat: number, lng: number) => void;
  initialLat?: number;
  initialLng?: number;
} | null = null;
jest.mock('@/shared/components/map/MapPickerModal', () => ({
  __esModule: true,
  default: (props: typeof mockMapProps) => {
    mockMapProps = props;
    return null;
  },
}));

jest.mock('@/shared/api/api', () => ({
  __esModule: true,
  default: {
    patch: jest.fn(),
    post: jest.fn(),
    get: jest.fn(),
    delete: jest.fn(),
  },
  validateApiUrl: jest.fn(() => 'http://localhost:8000'),
  setAuthToken: jest.fn(),
  setOnUnauthorized: jest.fn(),
}));

jest.mock('@/shared/services/socket.service', () => ({
  socketService: {
    connect: jest.fn(),
    disconnect: jest.fn(),
  },
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: jest.fn(() => ({ top: 0, bottom: 0, left: 0, right: 0 })),
}));

const mockRefreshProfile = jest.fn();

const mockOfficeIdentity = {
  id: 'identity-office-123',
  type: 'OFFICE',
  officeData: {
    name: 'المنار للعقارات',
    hqLocation: 'السالمية',
    about:
      'مكتب متخصص في بيع وتأجير العقارات السكنية والتجارية مع خدمات استشارية متكاملة.',
    services: 'من 9 صباحا حتى 5 مساءا',
    licenseActivity: 'تشطيبات،بناء،ديكور،كهرباء',
    licenseNumber: '6743963845',
    licenseExpiry: '15 ابريل 2027',
    logoUrl: 'https://example.com/logo.jpg',
    licenseFileUrl: null,
  },
};

describe('OfficeEditProfile (Figma Design Implementation 4494:136911 / 4494:138999)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: 'user-1',
        email: 'salemelshekh@gmail.com',
        phone: '58094586',
      } as any,
      activeIdentity: mockOfficeIdentity as any,
      refreshProfile: mockRefreshProfile,
    });
  });

  it('renders all sections and input labels matching Figma 4494:136911', async () => {
    const { getByText, getByPlaceholderText, getByTestId, queryByText } =
      await render(
      <OfficeEditProfile />
    );

    // Header & Section titles
    expect(getByText('تعديل الملف الشخصي')).toBeTruthy();
    expect(getByText('عن المكتب')).toBeTruthy();
    // The licence comes with «طلب التوثيق» now, as a company's (owner)
    expect(queryByText('رخصة المكتب')).toBeNull();

    // Section 1: عن المكتب labels
    expect(getByText('الاسم')).toBeTruthy();
    expect(getByText('البريد الالكتروني')).toBeTruthy();
    expect(getByText('رقم الهاتف')).toBeTruthy();
    // No WhatsApp for companies/offices: phone or in-app chat only
    expect(queryByText('رقم الواتساب')).toBeNull();
    expect(getByText('المقر الرئيسي')).toBeTruthy();
    expect(getByText('نبذة عن المكتب')).toBeTruthy();
    expect(getByText('مواعيد العمل')).toBeTruthy();

    // The licence shows read only (Figma 11312:199287); it's changed
    // through «طلب التوثيق» (owner)
    expect(getByText('رقم الرخصة')).toBeTruthy();
    expect(queryByText('حفظ الرخصة')).toBeNull();

    // Initial input placeholders
    // Prompts, not sample values that read as the office's data (QA)
    expect(getByPlaceholderText('اسم المكتب')).toBeTruthy();
    expect(getByPlaceholderText('البريد الإلكتروني')).toBeTruthy();
    expect(getByPlaceholderText('رقم الهاتف')).toBeTruthy();
    expect(getByPlaceholderText('اكتب نبذة عن المكتب...')).toBeTruthy();
    // المقر الرئيسي is picked on the map; the saved address shows in it
    expect(getByTestId('hq-location-field')).toHaveTextContent('السالمية');

    // Save button
    expect(getByText('حفظ التغييرات')).toBeTruthy();
  });

  it('Save button starts in disabled state when unmodified', async () => {
    const { getByText } = await render(<OfficeEditProfile />);

    const saveButtonText = getByText('حفظ التغييرات');
    fireEvent.press(saveButtonText);

    // Since form is not dirty, patch should NOT be called
    expect(apiClient.patch).not.toHaveBeenCalled();
  });

  it('Save button transitions to active state and submits when modified', async () => {
    (apiClient.patch as jest.Mock).mockResolvedValueOnce({
      data: { success: true },
    });

    const { getByTestId, getByDisplayValue } = await render(
      <OfficeEditProfile />
    );

    // Modify office name
    const nameInput = getByDisplayValue('المنار للعقارات');
    fireEvent.changeText(nameInput, 'مكتب المنار الحديث');

    await waitFor(() => {
      const button = getByTestId('save-button');
      expect(button.props.accessibilityState?.disabled).toBe(false);
    });

    const saveBtn = getByTestId('save-button');
    fireEvent.press(saveBtn);

    await waitFor(() => {
      // The account's fields only: /users/profile rejects the licence ones
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/users/profile',
        expect.objectContaining({ name: 'مكتب المنار الحديث' })
      );
      expect(mockRefreshProfile).toHaveBeenCalled();
    });
    const accountBody = (apiClient.patch as jest.Mock).mock.calls.find(
      ([url]) => url === '/users/profile'
    )[1];
    expect(accountBody.licenseNumber).toBeUndefined();

    // The office's fields go to its identity
    const identityCall = (apiClient.patch as jest.Mock).mock.calls.find(
      ([url]) => String(url).startsWith('/identities/')
    );
    const body: FormData = identityCall[1];
    // No licence from edit profile, made-up or not
    expect(body.has('licenseNumber')).toBe(false);
    expect(body.has('licenseExpiry')).toBe(false);
    // مواعيد العمل no longer overwrite the services text
    expect(body.has('services')).toBe(false);
  });

  // QA: only the address text was kept, so the profile's address could open
  // the map in the wrong spot
  const identityBody = (): FormData =>
    (apiClient.patch as jest.Mock).mock.calls.find(([url]) =>
      String(url).startsWith('/identities/'),
    )[1];

  it('saves the pin picked on the map with the address', async () => {
    (apiClient.patch as jest.Mock).mockResolvedValue({ data: {} });
    const { getByTestId } = await render(<OfficeEditProfile />);

    await act(() => mockMapProps!.onConfirm('الشرق، قطعة 1', 29.38, 47.99));
    await fireEvent.press(getByTestId('save-button'));

    await waitFor(() => expect(mockRefreshProfile).toHaveBeenCalled());
    const body = identityBody();
    expect(body.get('hqLocation')).toBe('الشرق، قطعة 1');
    expect(body.get('latitude')).toBe('29.38');
    expect(body.get('longitude')).toBe('47.99');
  });

  it('opens the map at the saved pin and keeps it on other edits', async () => {
    (apiClient.patch as jest.Mock).mockResolvedValue({ data: {} });
    useAuthStore.setState({
      activeIdentity: {
        ...mockOfficeIdentity,
        officeData: { ...mockOfficeIdentity.officeData, latitude: 29.3, longitude: 48 },
      } as any,
    });
    const screen = await render(<OfficeEditProfile />);
    expect(mockMapProps).toMatchObject({ initialLat: 29.3, initialLng: 48 });

    await fireEvent.changeText(
      screen.getByDisplayValue('المنار للعقارات'),
      'مكتب المنار الحديث',
    );
    await fireEvent.press(screen.getByTestId('save-button'));

    await waitFor(() => expect(mockRefreshProfile).toHaveBeenCalled());
    expect(identityBody().get('latitude')).toBe('29.3');
  });

  it('sends no pin when none was ever picked', async () => {
    (apiClient.patch as jest.Mock).mockResolvedValue({ data: {} });
    const screen = await render(<OfficeEditProfile />);
    await fireEvent.changeText(
      screen.getByDisplayValue('المنار للعقارات'),
      'مكتب المنار الحديث',
    );
    await fireEvent.press(screen.getByTestId('save-button'));

    await waitFor(() => expect(mockRefreshProfile).toHaveBeenCalled());
    expect(identityBody().has('latitude')).toBe(false);
  });

  // QA: an account that signs in by email, with no phone, was refused every
  // save with «رقم الهاتف مطلوب»
  const withLoginMethod = (loginMethod: string) =>
    (apiClient.get as jest.Mock).mockImplementation((url: string) =>
      Promise.resolve(
        url === '/users/account/login-method'
          ? { data: { loginMethod, phoneVerified: false } }
          : { data: {} },
      ),
    );

  const renameAndSave = async () => {
    const screen = await render(<OfficeEditProfile />);
    await waitFor(() =>
      expect(apiClient.get).toHaveBeenCalledWith('/users/account/login-method'),
    );
    await fireEvent.changeText(
      screen.getByDisplayValue('المنار للعقارات'),
      'مكتب المنار الحديث',
    );
    await fireEvent.press(screen.getByTestId('save-button'));
    return screen;
  };

  it('saves for an office signed in by email with no phone', async () => {
    withLoginMethod('EMAIL');
    (apiClient.patch as jest.Mock).mockResolvedValue({ data: {} });
    useAuthStore.setState({
      user: { id: 'user-1', email: 'salemelshekh@gmail.com', phone: null } as any,
    });
    const alertSpy = jest.spyOn(useAlertStore.getState(), 'showAlert');

    await renameAndSave();

    await waitFor(() =>
      expect(apiClient.patch).toHaveBeenCalledWith(
        '/users/profile',
        expect.objectContaining({ name: 'مكتب المنار الحديث', phone: '' }),
      ),
    );
    expect(alertSpy).not.toHaveBeenCalledWith(
      'تنبيه',
      'رقم الهاتف مطلوب للتواصل معك.',
    );
    alertSpy.mockRestore();
  });

  it('still asks an office that signs in by phone for one', async () => {
    withLoginMethod('PHONE');
    useAuthStore.setState({
      user: { id: 'user-1', email: 'salemelshekh@gmail.com', phone: null } as any,
    });
    const alertSpy = jest.spyOn(useAlertStore.getState(), 'showAlert');

    await renameAndSave();

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        'تنبيه',
        'رقم الهاتف مطلوب للتواصل معك.',
      ),
    );
    expect(apiClient.patch).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});
