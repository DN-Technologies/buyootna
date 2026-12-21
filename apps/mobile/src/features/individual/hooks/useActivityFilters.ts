import { useMemo } from 'react';

import { ActivityFilterType, FilterPill } from '@/features/individual/components/activity/ActivityFilterPills';
import type { AdDealFilter } from '@/features/individual/components/activity/constants';
import { ActivityItem } from '@/shared/hooks/properties/useMyActivity';
import { t } from '@/shared/i18n';

export type ActivitySortBy = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC';

// A hidden ad isn't active: nobody but its owner sees it
const isActiveAd = (item: ActivityItem) =>
  item.status === 'ACTIVE' && !item.isHidden;

/**
 * Derives the filter-pill counts and the filtered/sorted list shown on the
 * activity screen. Pure client-side filtering/sorting over the full
 * activity list already fetched by useMyActivity -- kept separate from the
 * screen so the derivation logic can be reasoned about (and tested)
 * independently of the FlashList/UI wiring.
 */
export function useActivityFilters(
  allData: ActivityItem[],
  activeFilterId: ActivityFilterType,
  sortBy: ActivitySortBy,
  dealFilter: AdDealFilter = 'ALL',
) {
  // The deal type (تصفية البحث) narrows everything, the chip counts too
  const data = useMemo(
    () =>
      dealFilter === 'ALL'
        ? allData
        : allData.filter((item) => item.type === dealFilter),
    [allData, dealFilter],
  );

  const filterPills: FilterPill[] = useMemo(() => {
    const allCount = data.length;
    const activeCount = data.filter(isActiveAd).length;
    const draftCount = data.filter((item) => item.status === 'DRAFT').length;
    const premiumCount = data.filter((item) => item.isPremium).length;
    const archivedCount = data.filter(
      (item) => item.status === 'EXPIRED' || item.status === 'CLOSED',
    ).length;

    // Reading order (right to left in the app's RTL layout)
    return [
      { id: 'ALL', label: t('activity.filter.all', { n: allCount }) },
      { id: 'ACTIVE', label: t('activity.filter.active', { n: activeCount }) },
      { id: 'PREMIUM', label: t('activity.filter.premium', { n: premiumCount }) },
      { id: 'DRAFT', label: t('activity.filter.draft', { n: draftCount }) },
      { id: 'ARCHIVED', label: t('activity.filter.archived', { n: archivedCount }) },
    ];
  }, [data]);

  const sortedAndFilteredData = useMemo(() => {
    const filteredData =
      activeFilterId === 'ALL'
        ? data
        : activeFilterId === 'PREMIUM'
          ? data.filter((item) => item.isPremium)
          : activeFilterId === 'ARCHIVED'
            ? data.filter(
                (item) => item.status === 'EXPIRED' || item.status === 'CLOSED',
              )
            : activeFilterId === 'ACTIVE'
              ? data.filter(isActiveAd)
              : data.filter((item) => item.status === activeFilterId);

    return [...filteredData].sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return (a.price ?? 0) - (b.price ?? 0);
      if (sortBy === 'PRICE_DESC') return (b.price ?? 0) - (a.price ?? 0);
      return (
        new Date(b.createdAt ?? 0).getTime() -
        new Date(a.createdAt ?? 0).getTime()
      );
    });
  }, [data, activeFilterId, sortBy]);

  return { filterPills, sortedAndFilteredData };
}
