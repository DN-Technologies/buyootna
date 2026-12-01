import {
  clientNumber,
  invoiceStatus,
  toInvoiceView,
  type InvoiceWithCompany,
} from '../service-invoice.view';

// The invoice design (BUYOOTNA IVC1): نوع العميل, رقم العميل, حالة الفاتورة
describe('service invoice view', () => {
  const base = {
    id: 'inv-1',
    invoiceNo: 'INV-2026-000024',
    identityId: 'co-1',
    clientName: 'خالد العتيبي',
    clientIdentityId: null,
    title: 'إعداد مخططات هندسية',
    warrantyMonths: '3',
    issueDate: new Date('2026-11-29'),
    dueDate: null,
    project: null,
    clientLocation: null,
    items: [],
    subtotal: 0,
    discount: 0,
    total: 0,
    paidAt: null,
    createdAt: new Date('2026-11-29'),
    identity: {
      companyData: { name: 'مكتب المدار', logoUrl: null, specialty: null },
    },
    clientIdentity: null,
  } as unknown as InvoiceWithCompany;

  it('names the client type from their account, or «عميل خارجي» when typed', () => {
    expect(toInvoiceView(base).clientType).toBe('عميل خارجي');
    for (const [type, label] of [
      ['INDIVIDUAL', 'فرد'],
      ['COMPANY', 'شركة'],
      ['OFFICE', 'مكتب'],
    ]) {
      const view = toInvoiceView({
        ...base,
        clientIdentityId: 'p-1',
        clientIdentity: { type },
      } as unknown as InvoiceWithCompany);
      expect(view.clientType).toBe(label);
    }
  });

  it('gives the same client the same number, and another client another one', () => {
    const a = clientNumber({
      identityId: 'co-1',
      clientIdentityId: 'p-1',
      clientName: 'x',
    });
    expect(a).toMatch(/^CUS-\d{5}$/);
    expect(
      clientNumber({
        identityId: 'co-1',
        clientIdentityId: 'p-1',
        clientName: 'y',
      }),
    ).toBe(a);
    const typed = clientNumber({
      identityId: 'co-1',
      clientIdentityId: null,
      clientName: ' Khaled ',
    });
    expect(
      clientNumber({
        identityId: 'co-1',
        clientIdentityId: null,
        clientName: 'khaled',
      }),
    ).toBe(typed);
    expect(
      clientNumber({
        identityId: 'co-1',
        clientIdentityId: null,
        clientName: 'sara',
      }),
    ).not.toBe(typed);
  });

  it('is still waiting on its due day, overdue only once that day has ended (Kuwait)', () => {
    // Due 1 Dec (Kuwait); it is 22:58 Kuwait time on 1 Dec
    const due = new Date('2026-12-01T06:00:00Z');
    expect(
      invoiceStatus(
        { paidAt: null, dueDate: due },
        new Date('2026-12-01T19:58:00Z'),
      ),
    ).toBe('PENDING');
    // 00:30 Kuwait on 2 Dec
    expect(
      invoiceStatus(
        { paidAt: null, dueDate: due },
        new Date('2026-12-01T21:30:00Z'),
      ),
    ).toBe('OVERDUE');
  });

  it('is paid, overdue past its due date, or waiting', () => {
    const now = new Date('2026-12-10');
    expect(invoiceStatus({ paidAt: new Date(), dueDate: null }, now)).toBe(
      'PAID',
    );
    expect(
      invoiceStatus({ paidAt: null, dueDate: new Date('2026-12-06') }, now),
    ).toBe('OVERDUE');
    expect(
      invoiceStatus({ paidAt: null, dueDate: new Date('2026-12-20') }, now),
    ).toBe('PENDING');
    expect(invoiceStatus({ paidAt: null, dueDate: null }, now)).toBe('PENDING');
  });
});
