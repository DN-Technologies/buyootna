import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import type { Language } from '@/shared/i18n';
import { pdfLanguage } from '@/shared/i18n/pdfLanguage';
import { clientInvoiceHtml } from '@/shared/utils/invoicePdf/clientInvoice';
import { day, money, PAGE } from '@/shared/utils/invoicePdf/kit';
import { paymentStatusText, pdfServiceName, pdfT } from '@/shared/utils/invoicePdf/pdfText';
import { statementHtml } from '@/shared/utils/invoicePdf/statement';
import {
  savePdfToDevice,
  type SaveResult,
  sharePdf,
} from '@/shared/utils/savePdfToDevice';

/** «فاتورة-INV-1.pdf» / «invoice-INV-1.pdf», in the PDF's language. */
export function invoiceFileName(invoiceNo: string, lng: Language = pdfLanguage()): string {
  const t = pdfT(lng);
  return t('pdf.invoice.fileName', { number: invoiceNo });
}

const fileNameOf = (lng: Language) => {
  const t = pdfT(lng);
  return t('pdf.statement.servicesFile');
};

/** One invoice in the «BUYOOTNA IVC1» client-invoice design, saved to the device. */
export function exportServiceInvoicePdf(invoice: ServiceInvoice): Promise<SaveResult> {
  const lng = pdfLanguage();
  return savePdfToDevice(
    clientInvoiceHtml(invoice, lng),
    invoiceFileName(invoice.invoiceNo, lng),
    PAGE.short,
  );
}

/** «مشاركة»: the same PDF in the system share sheet (WhatsApp, mail…). */
export function shareServiceInvoicePdf(invoice: ServiceInvoice): Promise<void> {
  const lng = pdfLanguage();
  return sharePdf(
    clientInvoiceHtml(invoice, lng),
    invoiceFileName(invoice.invoiceNo, lng),
    PAGE.short,
  );
}

/** The statement HTML for a list of service invoices (the design's page 1 layout). */
export function serviceInvoicesStatementHtml(
  invoices: ServiceInvoice[],
  now = new Date(),
  lng: Language = pdfLanguage(),
) {
  const t = pdfT(lng);
  const total = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const paid = invoices.filter((inv) => inv.paidAt).length;
  return statementHtml({
    title: t('pdf.statement.servicesTitle'),
    titleEn: 'SERVICE INVOICES STATEMENT',
    dates: invoices.map((inv) => inv.issueDate),
    cards: [
      { label: t('pdf.statement.totalInvoices'), value: String(invoices.length) },
      { label: t('pdf.statement.paidInvoices'), value: String(paid) },
      { label: t('pdf.statement.totalAmount'), value: money(total, lng) },
    ],
    columns: [
      t('pdf.invoice.number'),
      t('pdf.statement.service'),
      t('pdf.statement.company'),
      t('pdf.statement.client'),
      t('pdf.invoice.amount'),
      t('pdf.statement.date'),
      t('pdf.statement.status'),
    ],
    rows: invoices.map((inv) => [
      inv.invoiceNo,
      pdfServiceName(t, inv.title),
      inv.company.name,
      inv.clientName,
      money(inv.total, lng),
      day(inv.issueDate, lng) || '-',
      paymentStatusText(t, inv.paymentStatus ?? (inv.paidAt ? 'PAID' : 'PENDING')),
    ]),
    now,
    lng,
  });
}

/** Every invoice in the current list as one statement PDF. */
export function exportServiceInvoicesPdf(invoices: ServiceInvoice[]): Promise<SaveResult> {
  const lng = pdfLanguage();
  return savePdfToDevice(
    serviceInvoicesStatementHtml(invoices, new Date(), lng),
    fileNameOf(lng),
    PAGE.a4,
  );
}
