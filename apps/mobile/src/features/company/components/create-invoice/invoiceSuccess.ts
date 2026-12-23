import type { InvoiceSendOutcome } from '@/shared/api/company.service';
import { t } from '@/shared/i18n';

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
  if (sent.email === 'failed') lines.push(t('companyApp.invoice.emailFailed'));
  if (sent.email === 'limit')
    lines.push(t('companyApp.invoice.emailLimit'));
  if (sent.sms === 'failed') lines.push(t('companyApp.invoice.smsFailed'));
  if (sent.sms === 'no_allowance')
    lines.push(t('companyApp.invoice.smsNoAllowance'));
  return lines.length ? t('companyApp.invoice.shareYourself', { lines: lines.join(' ') }) : null;
}

const VIA = { email: t('officeApp.profile.email'), sms: t('companyApp.invoice.sms') } as const;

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
        ? t('companyApp.invoice.createdTitle')
        : t('companyApp.invoice.createdSentTitle'),
    successDescription: outside
      ? via.length
        ? t('companyApp.invoice.sentVia', { title, name, via: via.join(t('companyApp.invoice.viaAnd')) })
        : t('companyApp.invoice.canShare', { title, name })
      : t('companyApp.invoice.sentTo', { title, name }),
    successNote: deliveryNote(sent),
  };
}
