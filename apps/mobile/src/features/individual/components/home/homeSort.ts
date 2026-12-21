import type { RadioOption } from '@/shared/components/profile/RadioSelectionSheet';
import { t } from '@/shared/i18n';

// Matches the API's `sort` query param on GET /properties
export type HomeSort =
  | 'DEFAULT'
  | 'NEWEST'
  | 'OLDEST'
  | 'PRICE_DESC'
  | 'PRICE_ASC'
  | 'FEATURED'
  | 'MOST_VIEWED';

export const HOME_SORT_OPTIONS: RadioOption[] = [
  { label: t('common.all'), value: 'DEFAULT' },
  { label: t('discover.sort.featured'), value: 'FEATURED' },
  { label: t('activity.sort.newest'), value: 'NEWEST' },
  { label: t('discover.sort.mostViewed'), value: 'MOST_VIEWED' },
  { label: t('activity.sort.oldest'), value: 'OLDEST' },
  { label: t('activity.sort.priceDescShort'), value: 'PRICE_DESC' },
  { label: t('activity.sort.priceAscShort'), value: 'PRICE_ASC' },
];
