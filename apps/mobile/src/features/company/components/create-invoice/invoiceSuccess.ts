import type { InvoiceSendOutcome } from '@/shared/api/company.service';

export type SendResult = { email: InvoiceSendOutcome; sms: InvoiceSendOutcome };

/** A number to show until the server gives the real one. */
export function generateProvisionalInvoiceNo() {
  const year = new Date().getFullYear();
  const serial = 1 + Math.floor(Math.random() * 999999);
  return `INV-${year}-${String(serial).padStart(6, '0')}`;
}

/** What the success sheet says about an email / SMS that didn't go. */
export function deliveryNote(sent?: SendResult): string | null {
  if (!sent) return null;
  const lines: string[] = [];
  if (sent.email === 'failed') lines.push('تعذر ارسال البريد الالكتروني.');
  if (sent.email === 'limit')
    lines.push('لم يُرسل البريد: بلغت الحد اليومي لرسائل الفواتير.');
  if (sent.sms === 'failed') lines.push('تعذر ارسال الرسالة النصية.');
  if (sent.sms === 'no_allowance')
    lines.push('لم تُرسل الرسالة النصية: لا يوجد رصيد رسائل في باقتك.');
  return lines.length ? `${lines.join(' ')} يمكنك مشاركة الفاتورة بنفسك.` : null;
}

const VIA = { email: 'البريد الالكتروني', sms: 'رسالة نصية' } as const;

/**
 * The success sheet's title and line (Figma 10981-186698): an app user
 * always gets it; an outside client by what actually went out.
 */
export function successCopy(input: {
  outside: boolean;
  sent?: SendResult;
  title: string;
  billedName: string;
}) {
  const { outside, sent } = input;
  const title = input.title.trim();
  const name = input.billedName.trim();
  const via = sent
    ? (['email', 'sms'] as const).filter((k) => sent[k] === 'sent').map((k) => VIA[k])
    : [];
  return {
    successTitle:
      outside && via.length === 0
        ? 'تم انشاء الفاتورة بنجاح!'
        : 'تم انشاء وارسال الفاتورة بنجاح!',
    successDescription: outside
      ? via.length
        ? `تم ارسال فاتورة ${title} الى “${name}” عبر ${via.join(' و')}`
        : `يمكنك مشاركة فاتورة ${title} مع “${name}”`
      : `تم ارسال فاتورة ${title} الى “${name}”`,
    successNote: deliveryNote(sent),
  };
}
