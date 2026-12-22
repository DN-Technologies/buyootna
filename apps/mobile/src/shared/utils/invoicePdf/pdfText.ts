import { serviceKey } from '@/shared/data/serviceCatalog';
import { createTranslator, type Language } from '@/shared/i18n';
import { ar, en } from '@/shared/i18n/resources';

/**
 * Text for a PDF in its own language (Settings › «لغة الفواتير»), which may
 * differ from the app's: a translator fixed to that language.
 */
export type PdfT = (key: string, params?: Record<string, unknown>) => string;

const translators: Partial<Record<Language, PdfT>> = {};

export function pdfT(lng: Language): PdfT {
  translators[lng] ??= createTranslator(lng, {
    ar: { translation: ar },
    en: { translation: en },
  });
  return translators[lng]!;
}

export type PaymentStatus = 'PAID' | 'OVERDUE' | 'PENDING' | 'CANCELLED';

/** A service invoice's payment status, in the PDF's language. */
export function paymentStatusText(t: PdfT, status: PaymentStatus): string {
  switch (status) {
    case 'PAID':
      return t('pdf.status.paid');
    case 'OVERDUE':
      return t('pdf.status.overdue');
    case 'CANCELLED':
      return t('pdf.status.cancelled');
    default:
      return t('pdf.status.pending');
  }
}

/** A specialty or request type (stored in Arabic) in the PDF's language. */
export function pdfServiceName(t: PdfT, value: string | null | undefined): string {
  if (!value) return '';
  const key = serviceKey(value);
  return key ? t(`serviceCatalog.${key}`) : value;
}
