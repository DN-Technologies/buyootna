import type { MyCompanyProject } from '@/shared/api/company.service';
import { t } from '@/shared/i18n';

// «الترتيب حسب»: الكل keeps the server's order (newest first)
export type PortfolioSort = 'ALL' | 'NEWEST' | 'OLDEST';

export const PORTFOLIO_SORT_OPTIONS: { value: PortfolioSort; label: string }[] = [
  { value: 'ALL', label: t('common.all') },
  { value: 'NEWEST', label: t('activity.sort.newest') },
  { value: 'OLDEST', label: t('activity.sort.oldest') },
];

/** The projects matching the search (title or description), in the sort picked. */
export function visibleProjects(
  projects: MyCompanyProject[],
  search: string,
  sort: PortfolioSort,
): MyCompanyProject[] {
  const q = search.trim().toLowerCase();
  const matching = q
    ? projects.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
    : projects;
  if (sort === 'ALL') return matching;
  const time = (p: MyCompanyProject) => new Date(p.createdAt).getTime();
  return [...matching].sort((a, b) =>
    sort === 'NEWEST' ? time(b) - time(a) : time(a) - time(b),
  );
}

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

/** «19 مايو 2025», for تاريخ الانشاء. */
export function formatCreatedDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
