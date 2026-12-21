import { t } from '@/shared/i18n';
const ARABIC_MONTHS = [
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

/** "15 مايو 2026" */
export function formatAdDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '-';
  return `${date.getDate()} ${ARABIC_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
