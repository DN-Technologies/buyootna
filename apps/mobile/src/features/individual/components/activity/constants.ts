import type { ActivityTab } from '@/features/individual/components/activity/ActivityTabsRow';
import type { RadioOption } from '@/shared/components/profile/RadioSelectionSheet';
import { t } from '@/shared/i18n';

export type ActivityTabId = 'ads' | 'offers' | 'alerts';

export const TABS: ActivityTab<ActivityTabId>[] = [
  { id: 'ads', label: t('activity.tab.ads') },
  { id: 'offers', label: t('activity.tab.requests') },
  { id: 'alerts', label: t('activity.tab.alerts') },
];

// Where the header "+" goes on each tab
export const ADD_ROUTE_BY_TAB: Record<ActivityTabId, string> = {
  ads: '/add-listing',
  offers: '/request-quote',
  alerts: '/add-alert',
};

// تصفية البحث on اعلاناتي: the deal type (Figma bottom sheet). The status
// chips (نشطة، مسودة...) stay on the screen and combine with it. Values are
// the labels GET /properties/me/activity sends in `type`.
// i18n-ok: the API's values
export type AdDealFilter = 'ALL' | 'بيع' | 'إيجار' | 'بدل';

export const AD_DEAL_OPTIONS: RadioOption[] = [
  { label: t('common.all'), value: 'ALL' },
  // i18n-ok: the value is the API's
  { label: 'البيع', value: 'بيع' },
  // i18n-ok: the value is the API's
  { label: 'الايجار', value: 'إيجار' },
  // i18n-ok: the value is the API's
  { label: 'البدل', value: 'بدل' },
];

export type AdSortBy = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC';

export const AD_SORT_OPTIONS: RadioOption[] = [
  { label: t('activity.sort.newest'), value: 'NEWEST' },
  { label: t('activity.sort.priceDesc'), value: 'PRICE_DESC' },
  { label: t('activity.sort.priceAsc'), value: 'PRICE_ASC' },
];
