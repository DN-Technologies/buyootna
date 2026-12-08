// Shared by the «طلب التوثيق» specs: the app's modules they stand in
// for, the state those read, and request fixtures. Import it first, before
// what it mocks.
import { ActionSheetIOS } from 'react-native';

import { useCompanyVerification } from '../useCompanyVerification';
import type {
  MyVerification,
  VerificationRequest,
} from '../verification.service';

/** What the mocked modules read; tests set it and reset it after. */
export const mockState = {
  // The submit page's ?mode (renew: «تحديث البيانات»)
  mode: undefined as string | undefined,
  // The company's registered «التخصص» (null: an older company without one)
  specialty: null as string | null,
  // The profile in use: a company, or an office (verified like one, owner)
  type: 'COMPANY' as 'COMPANY' | 'OFFICE',
};

jest.mock('@gorhom/bottom-sheet');
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useRouter: () => jest.requireMock('expo-router').router,
  useLocalSearchParams: () => ({ mode: mockState.mode }),
  useFocusEffect: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn().mockResolvedValue({
    canceled: false,
    assets: [{ uri: 'file://license.jpg', name: 'license.jpg', size: 1000 }],
  }),
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (select: (state: object) => unknown) =>
    select({
      refreshProfile: jest.fn(),
      activeIdentity: {
        type: mockState.type,
        companyData:
          mockState.type === 'COMPANY'
            ? { specialty: mockState.specialty }
            : null,
      },
    }),
}));
jest.mock('../verification.service', () => ({
  ...jest.requireActual('../verification.service'),
  verificationService: {
    get: jest.fn(),
    submit: jest.fn().mockResolvedValue({}),
    resubmit: jest.fn().mockResolvedValue({}),
  },
}));
jest.mock('../useCompanyVerification', () => ({
  ...jest.requireActual('../useCompanyVerification'),
  useCompanyVerification: jest.fn(),
}));

// «رفع الرخصة» asks where from: these tests pick «الملفات (PDF)» (index 2)
jest
  .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
  .mockImplementation((_options, callback) => callback(2));

export const { showAlert } = jest.requireMock('@/shared/utils/alert');
// The sheets' present(), from __mocks__/@gorhom/bottom-sheet
export const { present } = jest.requireMock('@gorhom/bottom-sheet');
export const { router } = jest.requireMock('expo-router');
export const mockUseVerification = useCompanyVerification as jest.Mock;

export const request = (over: Partial<VerificationRequest> = {}) =>
  ({
    id: 'vr-1',
    status: 'PENDING',
    kind: 'NEW',
    licenseActivity: 'الاستشارات الهندسية والتصميم',
    licenseNumber: '98576389',
    licenseExpiry: '19 مايو 2029',
    licenseFileUrl: 'https://cdn/license.jpg',
    licenseFileName: 'license.jpg',
    licenseFileSize: 204800,
    licenseFileType: 'application/pdf',
    issues: null,
    submittedAt: '2026-09-11T09:35:00',
    reviewedAt: null,
    createdAt: '2026-09-11T09:35:00',
    ...over,
  }) as VerificationRequest;

export const mine = (over: Partial<MyVerification> = {}): MyVerification => ({
  isVerified: false,
  renewalDue: false,
  license: null,
  request: null,
  ...over,
});

/** What useCompanyVerification returns. */
export const hook = (over: object) => ({
  identityId: 'company-1',
  data: undefined,
  request: null,
  state: 'none',
  refetch: jest.fn(),
  invalidate: jest.fn().mockResolvedValue(undefined),
  ...over,
});

beforeEach(() => jest.clearAllMocks());
