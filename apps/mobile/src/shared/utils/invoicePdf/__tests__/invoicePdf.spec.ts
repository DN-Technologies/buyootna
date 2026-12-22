import type { InvoiceResponse } from '@/shared/api/invoices.service';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { invoicesStatementHtml } from '@/shared/utils/invoiceExportHelper';
import { clientInvoiceHtml } from '@/shared/utils/invoicePdf/clientInvoice';
import { day, document, esc, money, PAGE } from '@/shared/utils/invoicePdf/kit';
import { FIRST_PAGE_ROWS, MORE_PAGE_ROWS, pageRows, reportNumber } from '@/shared/utils/invoicePdf/statement';
import { serviceInvoicesStatementHtml } from '@/shared/utils/serviceInvoicePdf';

jest.mock('expo-print', () => ({ printToFileAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({ Directory: jest.fn(), File: jest.fn(), Paths: {} }));

// The «BUYOOTNA IVC1» invoice design
describe('invoice PDF kit', () => {
  it('escapes user text, in English digits', () => {
    expect(esc('<b>"A&B"</b>')).toBe('&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;');
    expect(esc('١٢')).toBe('12');
  });

  it('writes amounts with three decimals and dates in Arabic with Latin digits', () => {
    expect(money(1400)).toBe('1,400.000 د.ك');
    expect(money(92)).toBe('92.000 د.ك');
    expect(day('2026-11-29T09:00:00Z')).toContain('2026');
    expect(day('2026-11-29T09:00:00Z')).toMatch(/نوفمبر/);
    expect(day(null)).toBe('');
  });

  it('prints on the design page with Cairo, the logo and the pattern', () => {
    const html = document({ size: 'short', brandBlock: 'X', pages: ['Y'] });
    expect(html).toContain(`size: ${PAGE.short.width}pt ${PAGE.short.height}pt`);
    expect(html).toContain("font-family: 'Cairo'");
    expect(html).toContain('data:font/ttf;base64,');
    expect(html).toContain('data:image/png;base64,');
    expect(html).toContain('class="pattern"');
  });

  // The phone's engine printed ٢٠٢٦ with toLocaleDateString (real PDF)
  it('writes dates with Latin digits and Arabic months', () => {
    const d = new Date(2026, 10, 4, 12);
    expect(day(d)).toBe('04 نوفمبر 2026');
    expect(day(d)).not.toMatch(/[\u0660-\u0669]/);
  });

  it('splits long statements into pages, the logo pattern on each', () => {
    expect(pageRows([1, 2]).length).toBe(1);
    const rows = Array.from({ length: FIRST_PAGE_ROWS + MORE_PAGE_ROWS + 1 }, (_, i) => i);
    const pages = pageRows(rows);
    expect(pages.map((p) => p.length)).toEqual([FIRST_PAGE_ROWS, MORE_PAGE_ROWS, 1]);
    const html = invoicesStatementHtml(
      rows.map((i) => ({ id: String(i), invoiceNo: `INV-${i}`, planName: 'x', amount: 1, status: 'PENDING', createdAt: '2026-11-01' })) as InvoiceResponse[],
    );
    expect(html.match(/class="page"/g)).toHaveLength(3);
    expect(html.match(/class="pattern"/g)).toHaveLength(3);
    // The footer once, on the last page
    expect(html.match(/تم إنشاء هذا التقرير تلقائياً/g)).toHaveLength(1);
    expect(html.lastIndexOf('تم إنشاء')).toBeGreaterThan(html.lastIndexOf('class="page"'));
  });

  it('numbers statements RPT-year-5 digits', () => {
    expect(reportNumber(new Date('2026-11-29T10:00:01.234Z'))).toMatch(/^RPT-2026-\d{5}$/);
  });
});

describe('billing statement', () => {
  const invoices = [
    { id: '1', invoiceNo: 'INV-1', planName: 'الاساسية', planDetails: 'باقة الاساسية - 2 إعلانات', amount: 10, status: 'PAID', createdAt: '2026-11-01T10:00:00Z' },
    { id: '2', invoiceNo: 'INV-2', planName: 'الذهبية', planDetails: null, amount: 82, status: 'PENDING', createdAt: '2026-11-29T10:00:00Z' },
  ] as InvoiceResponse[];

  it('has the title, the three cards and a row per invoice', () => {
    const html = invoicesStatementHtml(invoices);
    expect(html).toContain('كشف تفصيلي بجميع الفواتير والاشتراكات');
    expect(html).toContain('DETAILED BILLING STATEMENT');
    expect(html).toContain('رقم التقرير');
    expect(html).toContain('الفترة');
    expect(html).toContain('92.000 د.ك');
    expect(html).toMatch(/الفواتير المدفوعة<\/div><div class="value">1</);
    expect(html).toContain('INV-1');
    expect(html).toContain('INV-2');
    expect(html).toContain('مدفوعة');
    expect(html).toContain('معلقة');
    expect(html).toContain('تم إنشاء هذا التقرير تلقائياً');
  });
});

describe('client invoice', () => {
  const invoice = {
    id: '1',
    invoiceNo: 'INV-2026-000024',
    title: 'إعداد مخططات هندسية',
    clientName: '<script>خالد</script>',
    linkedToClient: true,
    warrantyMonths: '3',
    issueDate: '2026-11-29T09:00:00Z',
    dueDate: '2026-12-06T09:00:00Z',
    project: 'فيلا سكنية خاصة',
    clientLocation: 'السالمية، الكويت',
    clientType: 'فرد',
    clientNo: 'CUS-00248',
    paymentStatus: 'PENDING',
    items: [{ name: 'إعداد المخطط المعماري', price: 600, qty: 1 }],
    subtotal: 600,
    discount: 100,
    total: 500,
    paidAt: null,
    createdAt: '2026-11-29T09:00:00Z',
    company: { name: 'مكتب المدار', logoUrl: null, specialty: 'AL MADAR ENGINEERING CONSULTANCY' },
  } as ServiceInvoice;

  it('shows the invoice, the client, the service and the totals', () => {
    const html = clientInvoiceHtml(invoice);
    for (const text of [
      'مكتب المدار',
      'AL MADAR ENGINEERING CONSULTANCY',
      'تم إصدار الفاتورة عبر منصة بيوتنا',
      'INV-2026-000024',
      'تاريخ الاستحقاق',
      'بانتظار الدفع',
      'نوع العميل:</b> فرد',
      'CUS-00248',
      'السالمية، الكويت',
      'إعداد مخططات هندسية',
      'فيلا سكنية خاصة',
      '3 أشهر',
      '600.000 د.ك',
      'الخصم',
      '500.000 د.ك',
      'منصة تجمع العقار والخدمات والفرص في مكان واحد.',
    ]) {
      expect(html).toContain(text);
    }
    expect(html).not.toContain('<script>');
  });

  it("shows the company's own logo, or Buyootna's when it has none", () => {
    const own = clientInvoiceHtml({
      ...invoice,
      company: { ...invoice.company, logoUrl: 'https://cdn.example.com/logo.png?a=1&b=2' },
    });
    expect(own).toContain('class="logo own" src="https://cdn.example.com/logo.png?a=1&amp;b=2"');
    expect(own).not.toContain('data:image/png;base64,');
    const none = clientInvoiceHtml(invoice);
    expect(none).toContain('<img class="logo" src="data:image/png;base64,');
  });

  // Owner: «د.ك» after the number; months typed on an Arabic keyboard (١٥)
  it('writes amounts as «4,500.000 د.ك» and months in English digits', () => {
    const html = clientInvoiceHtml({
      ...invoice,
      warrantyMonths: '١٥',
      items: [{ name: 'نجارة ٣', price: 1500, qty: 3 }],
    });
    expect(html).toContain('4,500.000 د.ك');
    expect(html).not.toMatch(/direction: ltr/);
    expect(html).toContain('15 شهراً');
    expect(html).toContain('نجارة 3');
    expect(html).not.toMatch(/[\u0660-\u0669]/);
  });

  it('leaves out what an older invoice does not have', () => {
    const html = clientInvoiceHtml({
      ...invoice,
      dueDate: null,
      project: null,
      clientLocation: null,
      clientType: undefined,
      clientNo: undefined,
      paymentStatus: undefined,
      warrantyMonths: null,
      discount: 0,
      paidAt: '2026-12-01T09:00:00Z',
    });
    for (const text of ['تاريخ الاستحقاق', 'المشروع', 'الموقع', 'رقم العميل', 'كفالة', 'الخصم']) {
      expect(html).not.toContain(text);
    }
    expect(html).toContain('مدفوعة');
  });

  it('lists service invoices on the statement page', () => {
    const html = serviceInvoicesStatementHtml([invoice]);
    expect(html).toContain('كشف فواتير الخدمات');
    expect(html).toContain('INV-2026-000024');
    expect(html).toContain('500.000 د.ك');
  });
});

// Settings › «لغة الفواتير» (owner, 2026-12-21)
describe('a PDF in English', () => {
  const invoice = {
    id: '1',
    invoiceNo: 'INV-9',
    // A request type from the catalogue: named in the PDF's language
    title: 'تصميم الواجهات',
    clientName: 'Khalid',
    linkedToClient: true,
    warrantyMonths: '3',
    issueDate: '2026-11-04T09:00:00Z',
    dueDate: null,
    project: null,
    clientLocation: null,
    clientType: null,
    clientNo: null,
    paymentStatus: 'PAID',
    items: [{ name: 'Plans', price: 600, qty: 1 }],
    subtotal: 600,
    discount: 0,
    total: 600,
    paidAt: '2026-11-05T09:00:00Z',
    createdAt: '2026-11-04T09:00:00Z',
    company: { name: 'Al Madar', logoUrl: null, specialty: null },
  } as unknown as ServiceInvoice;

  it('writes the client invoice left to right, in English', () => {
    const html = clientInvoiceHtml(invoice, 'en');
    expect(html).toContain('<html dir="ltr" lang="en">');
    expect(html).toContain('direction: ltr');
    for (const text of ['Invoice no.', 'Issue date', 'Paid', '3 months', '600.000 KWD', 'Total due', 'Issued through Buyootna', 'Facade design']) {
      expect(html).toContain(text);
    }
    expect(html).not.toMatch(/[\u0621-\u064A]/);
  });

  // One table row per item, and the striped rows' style
  it('keeps the items in table rows', () => {
    const two = { ...invoice, items: [...invoice.items, { name: 'Facade', price: 400, qty: 2 }] };
    for (const lng of ['ar', 'en'] as const) {
      const html = clientInvoiceHtml(two, lng);
      expect(html.match(/<tr>/g)).toHaveLength(3);
      expect(html).toContain('table.items tbody tr:nth-child(odd) td');
      const statement = serviceInvoicesStatementHtml([invoice, invoice], new Date(2026, 10, 30), lng);
      expect(statement.match(/<tr>/g)).toHaveLength(3);
    }
  });

  it('mirrors the design: what sat right sits left', () => {
    expect(clientInvoiceHtml(invoice, 'ar')).toContain('.parties > div { flex: 1; text-align: right; }');
    expect(clientInvoiceHtml(invoice, 'en')).toContain('.parties > div { flex: 1; text-align: left; }');
  });

  it('writes amounts, dates and the warranty in English', () => {
    expect(money(1400, 'en')).toBe('1,400.000 KWD');
    expect(day(new Date(2026, 10, 4), 'en')).toBe('04 November 2026');
    expect(clientInvoiceHtml({ ...invoice, warrantyMonths: '1' }, 'en')).toContain('1 month');
    expect(clientInvoiceHtml({ ...invoice, warrantyMonths: '1' }, 'ar')).toContain('شهر واحد');
    expect(clientInvoiceHtml({ ...invoice, warrantyMonths: '2' }, 'ar')).toContain('شهران');
  });

  it('writes the statements in English, with one title', () => {
    const billing = invoicesStatementHtml(
      [{ id: '1', invoiceNo: 'INV-1', planName: 'Gold', planDetails: null, amount: 10, status: 'OVERDUE', createdAt: '2026-11-01T10:00:00Z' }] as InvoiceResponse[],
      { single: true, lng: 'en' },
    );
    expect(billing).toContain('Invoice no. INV-1');
    expect(billing).toContain('Expired');
    expect(billing).toContain('10 KWD');
    expect(billing).not.toContain('<div class="en">');
    expect(billing).not.toMatch(/[\u0621-\u064A]/);
    const services = serviceInvoicesStatementHtml([invoice], new Date(2026, 10, 30), 'en');
    expect(services).toContain('Service invoices statement');
    expect(services).toContain('Total amount');
    expect(services).not.toMatch(/[\u0621-\u064A]/);
  });
});
