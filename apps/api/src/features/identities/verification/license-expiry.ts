// The licence's «تاريخ الانتهاء»: the app writes it as display text,
// "15 ابريل 2027" (day, Arabic month, year). The renewal reminder needs the
// date itself; the migration 20261207120000_verification_renewal reads old
// rows by the same rules.

const MONTHS: Record<string, number> = {
  يناير: 1,
  فبراير: 2,
  مارس: 3,
  ابريل: 4,
  أبريل: 4,
  إبريل: 4,
  مايو: 5,
  يونيو: 6,
  يوليو: 7,
  أغسطس: 8,
  اغسطس: 8,
  سبتمبر: 9,
  أكتوبر: 10,
  اكتوبر: 10,
  نوفمبر: 11,
  ديسمبر: 12,
};

const toWesternDigits = (text: string) =>
  text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/** Midnight UTC of the expiry day, or null when the text isn't a date. */
export function parseLicenseExpiry(
  text: string | null | undefined,
): Date | null {
  const match = toWesternDigits(text ?? '')
    .trim()
    .match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/);
  if (!match) return null;
  const month = MONTHS[match[2]];
  if (!month) return null;
  const [day, year] = [Number(match[1]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  // "31 فبراير" would roll over into March
  return date.getUTCDate() === day ? date : null;
}

/**
 * The date the app sent with the text (ISO, `licenseExpiryDate`), else the
 * text read as a date.
 */
export function licenseExpiryDate(
  iso: string | null | undefined,
  text: string | null | undefined,
): Date | null {
  if (iso) {
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return parseLicenseExpiry(text);
}

// «تحديث البيانات» opens, and the reminder goes out, this long before expiry
export const RENEWAL_WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** True when a licence expiring at `expiresAt` is due for renewal. */
export function isRenewalDue(
  expiresAt: Date | null | undefined,
  now = new Date(),
): boolean {
  return (
    !!expiresAt &&
    expiresAt.getTime() <= now.getTime() + RENEWAL_WINDOW_DAYS * DAY_MS
  );
}

export const renewalWindowEnd = (now = new Date()) =>
  new Date(now.getTime() + RENEWAL_WINDOW_DAYS * DAY_MS);
