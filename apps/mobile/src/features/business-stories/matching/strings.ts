import type { MatchCriterionKey } from '@/shared/api/listingMatches.service';
import { t } from '@/shared/i18n';

/** «عميل مطابق», «عميلان مطابقان», «5 عملاء مطابقين», «12 عميلاً مطابقاً». */
export function matchedClients(n: number): string {
  return t('bstories.matching.clients', { count: n });
}

// Business Stories D2 «عملاء مطابقون»: every word the sheet shows
export const MATCHES_TEXT = {
  title: t('bstories.matching.title'),
  intro:
    t('bstories.matching.intro'),
  score: (matched: number, stated: number) =>
    stated === 1
      ? t('bstories.matching.scoreOne')
      : t('bstories.matching.score', { matched, stated }),
  recorded: t('bstories.matching.recorded'),
  shared: t('bstories.matching.shared'),
  selectAll: t('bstories.matching.selectAll'),
  clearAll: t('bstories.matching.clearAll'),
  best: (shown: number, total: number) => t('bstories.matching.best', { shown, total }),
  outsideApp: (n: number) => t('bstories.matching.outsideApp', { count: n }),
  add: (n: number) =>
    n > 0 ? t('bstories.matching.addCount', { n }) : t('bstories.matching.add'),
  remove: t('bstories.matching.remove'),
  met: t('bstories.matching.met'),
  notMet: t('bstories.matching.notMet'),
};

export const CRITERION_LABEL: Record<MatchCriterionKey, string> = {
  type: t('bstories.matching.criterionLabel.type'),
  location: t('bstories.matching.criterionLabel.location'),
  category: t('bstories.matching.criterionLabel.category'),
  price: t('bstories.matching.criterionLabel.price'),
  areaSize: t('bstories.matching.criterionLabel.areaSize'),
  beds: t('bstories.matching.criterionLabel.beds'),
  baths: t('bstories.matching.criterionLabel.baths'),
  floors: t('bstories.matching.criterionLabel.floors'),
  years: t('bstories.matching.criterionLabel.years'),
};
