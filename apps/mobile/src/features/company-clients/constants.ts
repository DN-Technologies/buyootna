import type {
  ClientFilter,
  ClientSort,
  ClientStatus,
} from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';

// The row / profile badge (Figma 11012-44629)
export const STATUS_BADGE: Record<
  ClientStatus,
  { label: string; bg: string; fg: string }
> = {
  ACTIVE: { label: t('officeApp.ads.active'), bg: '#E1EFEC', fg: '#15A72B' },
  FEATURED: { label: t('activity.ads.featured'), bg: '#FFF5BA', fg: '#FFB400' },
  EXTERNAL: { label: t('companyApp.end.outside'), bg: '#DEE6FF', fg: '#0027C3' },
};

export const STATUS_ORDER: ClientStatus[] = ['ACTIVE', 'FEATURED', 'EXTERNAL'];

export const FILTER_PILLS: { key: ClientFilter; label: string }[] = [
  { key: 'all', label: t('common.all') },
  { key: 'active', label: t('clients.filter.active') },
  { key: 'external', label: t('clients.filter.external') },
  { key: 'featured', label: t('clients.filter.featured') },
];

// «الترتيب حسب» (frame 11068-151247)
export const SORT_OPTIONS: { key: ClientSort; label: string }[] = [
  { key: 'default', label: t('common.all') },
  { key: 'newest', label: t('activity.sort.newest') },
  { key: 'oldest', label: t('activity.sort.oldest') },
];

/** «3 طلبات · 4 فواتير» */
export const activityLine = (requests: number, invoices: number) =>
  `${t('clients.count.requests', { count: requests })} · ${t('clients.count.invoices', { count: invoices })}`;

/** An office has no invoices (Business Stories A3): «3 طلبات» only. */
export const requestsLine = (requests: number) =>
  t('clients.count.requests', { count: requests });

/** «منذ أسبوعين» for a note's time. */
export function timeAgo(value: string, now = new Date()): string {
  const days = Math.floor(
    (now.getTime() - new Date(value).getTime()) / 86_400_000,
  );
  if (days < 1) return t('time.today');
  if (days < 7) return t('clients.ago.days', { count: days });
  const weeks = Math.floor(days / 7);
  if (days < 30) return t('clients.ago.weeks', { count: weeks });
  const months = Math.floor(days / 30);
  if (months < 12) return t('clients.ago.months', { count: months });
  const years = Math.floor(days / 365);
  return t('clients.ago.years', { count: Math.max(1, years) });
}
