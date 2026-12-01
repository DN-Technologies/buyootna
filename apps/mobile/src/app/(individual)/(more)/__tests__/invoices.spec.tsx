import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';

import { invoicesService } from '@/shared/api/invoices.service';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { exportInvoicesToPdf } from '@/shared/utils/invoiceExportHelper';

import InvoicesScreen from '../invoices';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
}));
jest.mock('@/shared/utils/invoiceExportHelper', () => ({
  exportInvoicesToPdf: jest.fn(() => Promise.resolve('shared')),
}));
jest.mock('@/shared/api/invoices.service', () => ({
  invoicesService: { getInvoices: jest.fn() },
}));

const asProfile = (type: 'INDIVIDUAL' | 'COMPANY' | 'OFFICE') =>
  useAuthStore.setState({ activeIdentity: { id: 'p1', type } as never });

const screen = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InvoicesScreen />
    </QueryClientProvider>,
  );

describe('InvoicesScreen with no invoices: استعرض الباقات', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (invoicesService.getInvoices as jest.Mock).mockResolvedValue([]);
  });

  it.each([
    ['COMPANY', '/company-plans'],
    ['INDIVIDUAL', '/plans'],
    ['OFFICE', '/plans'],
  ] as const)('%s opens %s', async (type, route) => {
    asProfile(type);
    const { findByText } = await screen();
    fireEvent.press(await findByText('استعرض الباقات'));
    expect(mockPush).toHaveBeenCalledWith(route);
  });
});

// Owner: «تحميل» was only on paid invoices; every invoice has it now
describe('InvoicesScreen: تحميل on every invoice', () => {
  it.each(['PENDING', 'PAID', 'OVERDUE', 'CANCELLED'])('a %s invoice downloads', async (status) => {
    jest.clearAllMocks();
    asProfile('INDIVIDUAL');
    const invoice = {
      id: 'i1',
      invoiceNo: 'INV-1',
      planName: 'الذهبية',
      planDetails: 'باقة الذهبية - إعلان واحد',
      amount: 12,
      status,
      createdAt: '2026-11-30T10:00:00Z',
    };
    (invoicesService.getInvoices as jest.Mock).mockResolvedValue([invoice]);
    const { findByTestId } = await screen();
    await fireEvent.press(await findByTestId('invoice-download-i1'));
    expect(exportInvoicesToPdf).toHaveBeenCalledWith(
      [expect.objectContaining({ id: 'i1' })],
      expect.objectContaining({ fileName: 'فاتورة-INV-1.pdf' }),
    );
  });
});
