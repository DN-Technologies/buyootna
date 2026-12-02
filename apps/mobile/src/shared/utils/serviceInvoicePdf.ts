import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { clientInvoiceHtml } from '@/shared/utils/invoicePdf/clientInvoice';
import { day, money, PAGE } from '@/shared/utils/invoicePdf/kit';
import { statementHtml } from '@/shared/utils/invoicePdf/statement';
import {
  savePdfToDevice,
  type SaveResult,
  sharePdf,
} from '@/shared/utils/savePdfToDevice';

/** One invoice in the «BUYOOTNA IVC1» client-invoice design, saved to the device. */
export function exportServiceInvoicePdf(invoice: ServiceInvoice): Promise<SaveResult> {
  return savePdfToDevice(
    clientInvoiceHtml(invoice),
    `فاتورة-${invoice.invoiceNo}.pdf`,
    PAGE.short,
  );
}

/** «مشاركة»: the same PDF in the system share sheet (WhatsApp, mail…). */
export function shareServiceInvoicePdf(invoice: ServiceInvoice): Promise<void> {
  return sharePdf(
    clientInvoiceHtml(invoice),
    `فاتورة-${invoice.invoiceNo}.pdf`,
    PAGE.short,
  );
}

const STATUS = {
  PAID: 'مدفوعة',
  OVERDUE: 'متأخرة',
  PENDING: 'بانتظار الدفع',
  CANCELLED: 'ملغاة',
} as const;

/** The statement HTML for a list of service invoices (the design's page 1 layout). */
export function serviceInvoicesStatementHtml(invoices: ServiceInvoice[], now = new Date()) {
  const total = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const paid = invoices.filter((inv) => inv.paidAt).length;
  return statementHtml({
    title: 'كشف فواتير الخدمات',
    titleEn: 'SERVICE INVOICES STATEMENT',
    dates: invoices.map((inv) => inv.issueDate),
    cards: [
      { label: 'إجمالي الفواتير', value: String(invoices.length) },
      { label: 'الفواتير المدفوعة', value: String(paid) },
      { label: 'المبلغ الإجمالي', value: money(total) },
    ],
    columns: ['رقم الفاتورة', 'الخدمة', 'الشركة', 'العميل', 'المبلغ', 'التاريخ', 'الحالة'],
    rows: invoices.map((inv) => [
      inv.invoiceNo,
      inv.title,
      inv.company.name,
      inv.clientName,
      money(inv.total),
      day(inv.issueDate) || '-',
      STATUS[inv.paymentStatus ?? (inv.paidAt ? 'PAID' : 'PENDING')],
    ]),
    now,
  });
}

/** Every invoice in the current list as one statement PDF. */
export function exportServiceInvoicesPdf(invoices: ServiceInvoice[]): Promise<SaveResult> {
  return savePdfToDevice(
    serviceInvoicesStatementHtml(invoices),
    'فواتير-الخدمات.pdf',
    PAGE.a4,
  );
}
