import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';

// The API's rules (core/utils/user.utils.ts): a Kuwait mobile, or an email
const PHONE = /^(?:\+?965)?[569]\d{7}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * «رقم الهاتف أو البريد الالكتروني» (Figma 11057-13478): one box for either.
 * Returns which it is, or an error to show.
 */
export function parseContact(raw: string):
  | { phone: string; email?: undefined }
  | { email: string; phone?: undefined }
  | { error: string } {
  const value = latinDigits(raw).trim();
  if (!value) return { error: t('clients.contact.required') };
  if (value.includes('@')) {
    const email = value.toLowerCase();
    return EMAIL.test(email)
      ? { email }
      : { error: t('clients.contact.badEmail') };
  }
  const phone = value.replace(/[\s\-()]/g, '');
  return PHONE.test(phone) ? { phone } : { error: t('clients.contact.badPhone') };
}
