import { BadRequestException } from '@nestjs/common';
import { isEmail, isPhone } from '../../../core/utils/user.utils';

/** English digits whatever the keyboard typed (٠-٩ / ۰-۹). */
export const latinDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** For @Transform: trimmed, English digits, spaces/dashes out of phones. */
export const cleanPhone = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? latinDigits(value).replace(/[\s\-()]/g, '') || undefined
    : value;
export const cleanEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() || undefined : value;

/**
 * An outside client's contact: at least one of phone / email, each valid
 * (Kuwait mobile; an email).
 */
export function assertClientContact(phone?: string, email?: string) {
  if (!phone && !email) {
    throw new BadRequestException('أدخل رقم الهاتف أو البريد الالكتروني');
  }
  if (phone && !isPhone(phone)) {
    throw new BadRequestException('رقم الهاتف غير صحيح');
  }
  if (email && !isEmail(email)) {
    throw new BadRequestException('البريد الالكتروني غير صحيح');
  }
}
