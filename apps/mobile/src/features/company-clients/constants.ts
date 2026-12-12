import type {
  ClientFilter,
  ClientSort,
  ClientStatus,
} from '@/shared/api/companyClients.service';

// The row / profile badge (Figma 11012-44629)
export const STATUS_BADGE: Record<
  ClientStatus,
  { label: string; bg: string; fg: string }
> = {
  ACTIVE: { label: 'نشط', bg: '#E1EFEC', fg: '#15A72B' },
  FEATURED: { label: 'مميز', bg: '#FFF5BA', fg: '#FFB400' },
  EXTERNAL: { label: 'خارج التطبيق', bg: '#DEE6FF', fg: '#0027C3' },
};

export const STATUS_ORDER: ClientStatus[] = ['ACTIVE', 'FEATURED', 'EXTERNAL'];

export const FILTER_PILLS: { key: ClientFilter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'active', label: 'نشطون' },
  { key: 'external', label: 'خارجيون' },
  { key: 'featured', label: 'مميزون' },
];

// «الترتيب حسب» (frame 11068-151247)
export const SORT_OPTIONS: { key: ClientSort; label: string }[] = [
  { key: 'default', label: 'الكل' },
  { key: 'newest', label: 'الأحدث أولاً' },
  { key: 'oldest', label: 'الأقدم أولاً' },
];

/** «3 طلبات · 4 فواتير» */
export const activityLine = (requests: number, invoices: number) =>
  `${requests} ${requests === 1 ? 'طلب' : 'طلبات'} · ${invoices} ${
    invoices === 1 ? 'فاتورة' : 'فواتير'
  }`;

/** An office has no invoices (Business Stories A3): «3 طلبات» only. */
export const requestsLine = (requests: number) =>
  `${requests} ${requests === 1 ? 'طلب' : 'طلبات'}`;

/** «منذ أسبوعين» for a note's time. */
export function timeAgo(value: string, now = new Date()): string {
  const days = Math.floor(
    (now.getTime() - new Date(value).getTime()) / 86_400_000,
  );
  if (days < 1) return 'اليوم';
  if (days === 1) return 'منذ يوم';
  if (days === 2) return 'منذ يومين';
  if (days < 7) return `منذ ${days} أيام`;
  const weeks = Math.floor(days / 7);
  if (days < 30) {
    return weeks === 1 ? 'منذ أسبوع' : weeks === 2 ? 'منذ أسبوعين' : `منذ ${weeks} أسابيع`;
  }
  const months = Math.floor(days / 30);
  if (months < 12) {
    return months === 1 ? 'منذ شهر' : months === 2 ? 'منذ شهرين' : `منذ ${months} أشهر`;
  }
  const years = Math.floor(days / 365);
  return years <= 1 ? 'منذ سنة' : `منذ ${years} سنوات`;
}
