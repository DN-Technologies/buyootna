import { t } from '@/shared/i18n';
const MONTHS = [
  t('time.month.january'),
  t('time.month.february'),
  t('time.month.march'),
  t('time.month.april'),
  t('time.month.may'),
  t('time.month.june'),
  t('time.month.july'),
  t('time.month.august'),
  t('time.month.september'),
  t('time.month.october'),
  t('time.month.november'),
  t('time.month.december'),
];
const DAYS = [
  t('time.weekday.sunday'),
  t('time.weekday.monday'),
  t('time.weekday.tuesday'),
  t('time.weekday.wednesday'),
  t('time.weekday.thursday'),
  t('time.weekday.friday'),
  t('time.weekday.saturday'),
];

/** "5 مايو 2026" */
export function formatDay(value: string | Date): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "الأربعاء، 5 يوليو 2026 • 09:30 صباحاً" */
export function formatDayTime(value: string | Date): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const h = d.getHours();
  const hour12 = String(h % 12 || 12).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const period = h < 12 ? t('serviceInvoices.am') : t('serviceInvoices.pm');
  return `${DAYS[d.getDay()]}، ${formatDay(d)} • ${hour12}:${minutes} ${period}`;
}

/** "1300 د.ك" -- whole numbers without decimals */
export function formatMoney(amount: number): string {
  const value = Number.isInteger(amount) ? amount : amount.toFixed(3);
  return t('common.amountKwd', { amount: value });
}

/** The card's bottom line: the payment date, or that it's awaited. */
export function paymentLine(paidAt: string | null): string {
  return paidAt
    ? t('serviceInvoices.paidOn', { date: formatDay(paidAt) })
    : t('serviceInvoices.awaitingPayment');
}

/** "3 شهور" for a warranty given as a bare number of months */
export function formatWarranty(value: string | null): string | null {
  if (!value) return null;
  return /^\d+$/.test(value.trim()) ? t('serviceInvoices.warrantyMonths', { n: value.trim() }) : value;
}
