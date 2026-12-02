// QA: pressing a company form's button with the keyboard up left it there,
// and the success sheet (or an error) opened underneath it. Each form now
// closes the keyboard first, before anything is sent.
import { act, renderHook } from '@testing-library/react-native';
import { Keyboard, Share } from 'react-native';

import { companyService } from '@/shared/api/company.service';
import { propertiesService } from '@/shared/api/properties.service';
import { useAlertStore } from '@/shared/store/useAlertStore';

import { useAddProject } from '../add-project/useAddProject';
import { useAddService } from '../add-service/useAddService';
import { useCreateInvoice } from '../create-invoice/useCreateInvoice';

const mockEvents: string[] = [];

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
  useQuery: () => ({ data: undefined }),
}));
jest.mock('@/shared/hooks/auth/useIdentity', () => ({
  useIdentity: () => ({
    displayName: 'شركة',
    avatarUrl: null,
    activeIdentity: { companyData: { specialty: 'مكتب هندسي' } },
  }),
}));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (selector: (s: object) => unknown) =>
    selector({ refreshProfile: jest.fn() }),
}));
jest.mock('@/features/company/hooks/useMyCompanyServices', () => ({
  useMyCompanyServices: () => ({ services: [], specialty: null, isLoading: false }),
}));
jest.mock('@/shared/api/company.service', () => ({
  companyService: {
    createService: jest.fn(),
    createProject: jest.fn(),
    createInvoice: jest.fn(),
  },
}));
const mockSharePdf = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('@/shared/utils/savePdfToDevice', () => ({
  sharePdf: (...args: unknown[]) => mockSharePdf(...args),
}));
jest.mock('@/shared/api/properties.service', () => ({
  propertiesService: { uploadImages: jest.fn() },
}));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' }),
  ),
  launchImageLibraryAsync: jest.fn(() =>
    Promise.resolve({ canceled: false, assets: [{ uri: 'file:///a.jpg' }] }),
  ),
}));

const recordCall = (label: string) => () => {
  mockEvents.push(label);
  return Promise.resolve({ invoice: { invoiceNo: 'INV-1' } });
};
const failCall = (label: string) => () => {
  mockEvents.push(label);
  return Promise.reject(new Error('down'));
};
// «العميل»: an app user the company dealt with
const appUser = (name: string) => ({
  clientId: null,
  identityId: 'persona-1',
  name,
  internalName: null,
  avatarUrl: null,
  phone: null,
  email: null,
  isExternal: false,
  inList: false,
  hasRequest: true,
  requestsCount: 1,
  invoicesCount: 0,
  lastDealtAt: null,
  lastInvoiceAt: null,
});
const sheet = () => ({
  present: jest.fn(() => mockEvents.push('sheet')),
  dismiss: jest.fn(),
});

describe('company forms close the keyboard when their button is pressed', () => {
  beforeEach(() => {
    mockEvents.length = 0;
    jest
      .spyOn(Keyboard, 'dismiss')
      .mockImplementation(() => void mockEvents.push('keyboard'));
    jest.spyOn(Share, 'share').mockResolvedValue({ action: 'dismissedAction' });
    jest
      .spyOn(useAlertStore.getState(), 'showAlert')
      .mockImplementation(() => void mockEvents.push('alert'));
    (propertiesService.uploadImages as jest.Mock).mockResolvedValue(['u']);
  });
  afterEach(() => jest.restoreAllMocks());

  it('اصدار فاتورة: before sending, so the success sheet is in view', async () => {
    (companyService.createInvoice as jest.Mock).mockImplementation(
      recordCall('send'),
    );
    const { result } = await renderHook(() => useCreateInvoice());
    (result.current.successSheetRef as { current: unknown }).current = sheet();
    await act(async () => result.current.pickCandidate(appUser('أحمد')));
    await act(async () => result.current.setTitle('صيانة'));
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());

    expect(mockEvents).toEqual(['keyboard', 'send', 'sheet']);
  });

  // The invoice design (BUYOOTNA IVC1): المشروع, موقع العميل, تاريخ الاستحقاق
  it('اصدار فاتورة: sends the project, client location and due date', async () => {
    (companyService.createInvoice as jest.Mock).mockResolvedValue({
      success: true,
      invoice: { invoiceNo: 'INV-2026-000024', total: 0 },
    });
    const { result } = await renderHook(() => useCreateInvoice());
    (result.current.successSheetRef as { current: unknown }).current = sheet();
    await act(async () => result.current.pickCandidate(appUser('خالد العتيبي')));
    await act(async () => result.current.setTitle('إعداد مخططات هندسية'));
    await act(async () => result.current.setProject(' فيلا سكنية خاصة '));
    await act(async () => result.current.setClientLocation('السالمية، الكويت'));
    const due = new Date(Date.now() + 7 * 86400000);
    await act(async () => result.current.setDueDate(due));
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());

    expect(companyService.createInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        project: 'فيلا سكنية خاصة',
        clientLocation: 'السالمية، الكويت',
        dueDate: due.toISOString(),
      }),
    );
  });

  // Owner: the success sheet, then «مشاركة الفاتورة» shares its PDF; the
  // share sheet no longer opens by itself
  it('اصدار فاتورة: shares the issued invoice as a PDF from the success sheet', async () => {
    const issued = {
      id: 'inv-5',
      invoiceNo: 'INV-2026-000005',
      title: 'تجربة',
      clientName: 'ابراهيم',
      linkedToClient: true,
      warrantyMonths: null,
      issueDate: '2026-12-01T10:00:00Z',
      items: [{ name: 'نجارة', price: 1500, qty: 3 }],
      subtotal: 4500,
      discount: 0,
      total: 4500,
      paidAt: null,
      createdAt: '2026-12-01T10:00:00Z',
      company: { name: 'المجد', logoUrl: null, specialty: null },
    };
    (companyService.createInvoice as jest.Mock).mockResolvedValue({ success: true, invoice: issued });
    const { result } = await renderHook(() => useCreateInvoice());
    (result.current.successSheetRef as { current: unknown }).current = sheet();
    await act(async () => result.current.pickCandidate(appUser('ابراهيم')));
    await act(async () => result.current.setTitle('تجربة'));
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());

    expect(companyService.createInvoice).toHaveBeenCalledWith(
      expect.objectContaining({ identityId: 'persona-1', clientName: 'ابراهيم' }),
    );
    expect(mockSharePdf).not.toHaveBeenCalled();
    expect(result.current.canShare).toBe(true);

    await act(async () => result.current.shareIssued());
    expect(mockSharePdf).toHaveBeenCalledWith(
      expect.stringContaining('INV-2026-000005'),
      'فاتورة-INV-2026-000005.pdf',
      { width: 595, height: 664 },
    );
    expect(Share.share).not.toHaveBeenCalled();
  });

  // «الاسم في الفاتورة» is what's printed: it starts as the client's name
  it('اصدار فاتورة: prints «الاسم في الفاتورة», edited or not', async () => {
    (companyService.createInvoice as jest.Mock).mockResolvedValue({ success: true, invoice: { invoiceNo: 'INV-7' } });
    const { result } = await renderHook(() => useCreateInvoice());
    (result.current.successSheetRef as { current: unknown }).current = sheet();
    await act(async () => result.current.pickCandidate(appUser('محمد خالد')));
    expect(result.current.billedName).toBe('محمد خالد');
    await act(async () => result.current.setBilledName('مؤسسة محمد'));
    await act(async () => result.current.setTitle('صيانة'));
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    expect(companyService.createInvoice).toHaveBeenCalledWith(
      expect.objectContaining({ clientName: 'مؤسسة محمد' }),
    );
  });

  // A client outside the app with a contact: first how to send it
  it('اصدار فاتورة: asks an outside client\'s way of sending, then sends it', async () => {
    (companyService.createInvoice as jest.Mock).mockClear();
    (companyService.createInvoice as jest.Mock).mockResolvedValue({
      success: true,
      invoice: { invoiceNo: 'INV-8' },
      sent: { email: 'skipped', sms: 'no_allowance' },
    });
    const { result } = await renderHook(() => useCreateInvoice());
    (result.current.successSheetRef as { current: unknown }).current = sheet();
    const send = sheet();
    (result.current.sendSheetRef as { current: unknown }).current = send;
    await act(async () =>
      result.current.pickExternal({ name: 'ابراهيم', phone: '99887766', saveToClients: true }),
    );
    await act(async () => result.current.setTitle('صيانة'));
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    await act(async () => result.current.primaryAction());
    expect(send.present).toHaveBeenCalled();
    expect(companyService.createInvoice).not.toHaveBeenCalled();

    await act(async () => result.current.submitWith({ sms: true }));
    expect(companyService.createInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        clientName: 'ابراهيم',
        clientPhone: '99887766',
        saveToClients: true,
        send: { sms: true },
      }),
    );
    expect(result.current.successTitle).toBe('تم انشاء الفاتورة بنجاح!');
    expect(result.current.successNote).toContain('لا يوجد رصيد رسائل');
  });

  it('اصدار فاتورة: moving the issue date past the due date drops the due date', async () => {
    const { result } = await renderHook(() => useCreateInvoice());
    await act(async () => result.current.setDueDate(new Date('2027-01-05')));
    await act(async () => result.current.setIssueDate(new Date('2027-01-10')));
    expect(result.current.dueDate).toBeNull();
  });

  it('إضافة مشروع: before uploading, so the success sheet is in view', async () => {
    (companyService.createProject as jest.Mock).mockImplementation(
      recordCall('send'),
    );
    const { result } = await renderHook(() => useAddProject());
    (result.current.successSheetRef as { current: unknown }).current = sheet();
    await act(async () => result.current.setProjectTitle('فيلا'));
    await act(async () => result.current.setDescription('تشطيب كامل'));
    await act(async () => result.current.pickImages());
    expect(result.current.isValid).toBe(true);
    await act(async () => result.current.submit());

    expect(mockEvents).toEqual(['keyboard', 'send', 'sheet']);
  });

  it('إضافة خدمة: before sending, so an error is in view too', async () => {
    (companyService.createService as jest.Mock).mockImplementation(
      failCall('send'),
    );
    const { result } = await renderHook(() => useAddService());
    await act(async () => result.current.selectSpecialty('مكتب هندسي'));
    await act(async () => result.current.toggleType('مخططات تنفيذية'));
    expect(result.current.isValid).toBe(true);
    await act(async () => result.current.submit());

    expect(mockEvents).toEqual(['keyboard', 'send', 'alert']);
  });
});
