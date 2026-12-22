import { t } from '@/shared/i18n';
// The client sees invoices addressed to them; the company sees what it issued
export type InvoicesMode = 'client' | 'company';

// الكل keeps the API default (newest first)
export type InvoiceSortOption = 'all' | 'newest' | 'oldest';

export const SORT_OPTIONS: { key: InvoiceSortOption; label: string }[] = [
  { key: 'all', label: t('common.all') },
  { key: 'newest', label: t('activity.sort.newest') },
  { key: 'oldest', label: t('activity.sort.oldest') },
];
