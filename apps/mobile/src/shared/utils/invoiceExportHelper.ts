import { InvoiceResponse } from '@/shared/api/invoices.service';
import { day, money, PAGE } from '@/shared/utils/invoicePdf/kit';
import { statementHtml } from '@/shared/utils/invoicePdf/statement';
import { savePdfToDevice, type SaveResult } from '@/shared/utils/savePdfToDevice';

interface ExportOptions {
  // What the PDF is: the statement (default) or one invoice
  subtitle?: string;
  fileName?: string;
}

const STATUS: Record<string, string> = {
  PAID: 'مدفوعة',
  OVERDUE: 'منتهية',
  CANCELLED: 'ملغية',
};

/** «10 د.ك» in a row (the cards use three decimals). */
const rowAmount = (amount: number) =>
  `${Number((amount || 0).toFixed(3)).toLocaleString('en-US')} د.ك`;

/** The statement HTML (the «BUYOOTNA IVC1» design, page 1). */
export function invoicesStatementHtml(
  invoices: InvoiceResponse[],
  subtitle = 'كشف تفصيلي بجميع الفواتير والاشتراكات',
  now = new Date(),
): string {
  const total = invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const paid = invoices.filter((inv) => inv.status === 'PAID').length;
  return statementHtml({
    title: subtitle,
    titleEn: invoices.length === 1 ? 'INVOICE' : 'DETAILED BILLING STATEMENT',
    dates: invoices.map((inv) => inv.createdAt),
    cards: [
      { label: 'إجمالي الفواتير', value: String(invoices.length) },
      { label: 'الفواتير المدفوعة', value: String(paid) },
      { label: 'المبلغ الإجمالي', value: money(total) },
    ],
    columns: ['رقم الفاتورة', 'الباقة', 'التفاصيل', 'المبلغ', 'التاريخ', 'الحالة'],
    rows: invoices.map((inv) => [
      inv.invoiceNo,
      inv.planName,
      inv.planDetails || '-',
      rowAmount(inv.amount),
      day(inv.createdAt) || '-',
      STATUS[inv.status] ?? 'معلقة',
    ]),
    now,
  });
}

/** A PDF of these invoices, saved into a folder the user picks. */
export async function exportInvoicesToPdf(
  invoices: InvoiceResponse[],
  {
    subtitle = 'كشف تفصيلي بجميع الفواتير والاشتراكات',
    fileName = 'كشف-الفواتير.pdf',
  }: ExportOptions = {},
): Promise<SaveResult> {
  if (!invoices || invoices.length === 0) return 'cancelled';
  return savePdfToDevice(invoicesStatementHtml(invoices, subtitle), fileName, PAGE.a4);
}
