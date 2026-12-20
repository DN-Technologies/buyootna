import type { PackageHistoryItem } from '@/shared/api/plans.service';
import { toWesternDigits } from '@/shared/utils/arabicNumerals';
import { FORWARD_ARROW } from '@/shared/utils/rtlText';

// The dates under a bundle in «سجل الاعلانات» (Figma 10634:93463):
// active «تاريخ الانتهاء: 12 يوليو 2027», ended «12 مارس ← 12 أكتوبر 2027»

const AR_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const parse = (iso?: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

const dayMonth = (date: Date) => `${date.getDate()} ${AR_MONTHS[date.getMonth()]}`;
const fullDate = (date: Date) => `${dayMonth(date)} ${date.getFullYear()}`;

export function formatPackageDates(
  item: Pick<PackageHistoryItem, 'status' | 'createdAt' | 'expiresAt' | 'dateText'>,
): string {
  const ends = parse(item.expiresAt);
  // Older APIs send only dateText, in Arabic digits
  if (!ends) return toWesternDigits(item.dateText ?? '');
  if (item.status === 'ACTIVE') return `تاريخ الانتهاء: ${fullDate(ends)}`;

  const starts = parse(item.createdAt);
  if (!starts) return fullDate(ends);
  // The year once when both ends share it
  const from =
    starts.getFullYear() === ends.getFullYear()
      ? dayMonth(starts)
      : fullDate(starts);
  return `${from} ${FORWARD_ARROW} ${fullDate(ends)}`;
}
