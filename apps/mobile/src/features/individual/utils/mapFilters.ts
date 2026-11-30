import type {
  HomeFilters,
  HomeFilterTab,
} from '@/features/individual/components/home/filter/homeFilter';

const digits = (v: string) => v.replace(/[^\d]/g, '');

/** The red number on the filter button: every filter on (Figma 211:51307). */
export function countMapFilters(tab: Exclude<HomeFilterTab, 'offices'> | undefined, f: HomeFilters): number {
  let n = (f.governorateId ? 1 : 0) + (f.areaId ? 1 : 0);
  if (!tab) return n;
  if (digits(f.maxPrice)) n += 1;
  if (tab === 'exchange') {
    n += (f.exchangeCategory ? 1 : 0) + (digits(f.requestYear) ? 1 : 0) + (digits(f.requiredYear) ? 1 : 0);
  } else {
    n += f.categories.length;
  }
  return n;
}
