import { InvoiceResponse } from '@/shared/api/invoices.service';
import type { Language } from '@/shared/i18n';
import { pdfLanguage } from '@/shared/i18n/pdfLanguage';
import { day, money, PAGE } from '@/shared/utils/invoicePdf/kit';
import { type PdfT,pdfT } from '@/shared/utils/invoicePdf/pdfText';
import { statementHtml } from '@/shared/utils/invoicePdf/statement';
import { savePdfToDevice, type SaveResult } from '@/shared/utils/savePdfToDevice';

interface ExportOptions {
  // One invoice («فاتورة رقم …»), not the statement of the whole list
  single?: boolean;
}

/** A subscription invoice's status, in the PDF's language. */
function planStatus(t: PdfT, status: string): string {
  if (status === 'PAID') return t('pdf.planStatus.paid');
  if (status === 'OVERDUE') return t('pdf.planStatus.expired');
  if (status === 'CANCELLED') return t('pdf.planStatus.cancelled');
  return t('pdf.planStatus.pending');
}

/** «10 د.ك» in a row (the cards use three decimals). */
const rowAmount = (amount: number, lng: Language) => {
  const t = pdfT(lng);
  return t('pdf.kwd', {
    amount: Number((amount || 0).toFixed(3)).toLocaleString('en-US'),
  });
};

/**
 * The statement HTML (the «BUYOOTNA IVC1» design, page 1), in the PDF
 * language (Settings › «لغة الفواتير»). With `single`, titled as that one
 * invoice.
 */
export function invoicesStatementHtml(
  invoices: InvoiceResponse[],
  { single = false, now = new Date(), lng = pdfLanguage() }: ExportOptions & { now?: Date; lng?: Language } = {},
): string {
  const t = pdfT(lng);
  const total = invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const paid = invoices.filter((inv) => inv.status === 'PAID').length;
  return statementHtml({
    title: single
      ? t('pdf.statement.invoiceTitle', { number: invoices[0]?.invoiceNo ?? '' })
      : t('pdf.statement.billingTitle'),
    titleEn: invoices.length === 1 ? 'INVOICE' : 'DETAILED BILLING STATEMENT',
    dates: invoices.map((inv) => inv.createdAt),
    cards: [
      { label: t('pdf.statement.totalInvoices'), value: String(invoices.length) },
      { label: t('pdf.statement.paidInvoices'), value: String(paid) },
      { label: t('pdf.statement.totalAmount'), value: money(total, lng) },
    ],
    columns: [
      t('pdf.invoice.number'),
      t('pdf.statement.plan'),
      t('pdf.statement.details'),
      t('pdf.invoice.amount'),
      t('pdf.statement.date'),
      t('pdf.statement.status'),
    ],
    rows: invoices.map((inv) => [
      inv.invoiceNo,
      inv.planName,
      inv.planDetails || '-',
      rowAmount(inv.amount, lng),
      day(inv.createdAt, lng) || '-',
      planStatus(t, inv.status),
    ]),
    now,
    lng,
  });
}

/** A PDF of these invoices, saved into a folder the user picks. */
export async function exportInvoicesToPdf(
  invoices: InvoiceResponse[],
  { single = false }: ExportOptions = {},
): Promise<SaveResult> {
  if (!invoices || invoices.length === 0) return 'cancelled';
  const lng = pdfLanguage();
  const t = pdfT(lng);
  const fileName = single
    ? t('pdf.invoice.fileName', { number: invoices[0].invoiceNo })
    : t('pdf.statement.billingFile');
  return savePdfToDevice(invoicesStatementHtml(invoices, { single, lng }), fileName, PAGE.a4);
}
