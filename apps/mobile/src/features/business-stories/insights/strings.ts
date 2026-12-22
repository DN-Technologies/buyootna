import { t } from '@/shared/i18n';

// Business Stories D3 «المطابقة»: every word its screens show

/** «عميل واحد», «عميلان», «5 عملاء», «12 عميلاً». */
export function clients(n: number): string {
  return t('bstories.insights.clients', { count: n });
}

export const INSIGHTS_TEXT = {
  title: t('bstories.insights.title'),
  entryTitle: t('bstories.insights.entryTitle'),
  entryBody: t('bstories.insights.entryBody'),
  intro: (days: number) =>
    t('bstories.insights.intro', { days }),
  newest: (n: number) => t('bstories.insights.newest', { n }),
  deletedListings: t('bstories.insights.deletedListings'),
  suits: (n: number) =>
    n > 0 ? t('bstories.insights.suits', { clients: clients(n) }) : t('bstories.insights.suitsNone'),
  closed: t('bstories.insights.closed'),
  byCriterion: t('bstories.insights.byCriterion'),
  ofStated: (met: number, stated: number) => t('bstories.insights.ofStated', { met, stated }),
  stories: (n: number) => t('bstories.insights.stories', { count: n }),
  noStory: t('bstories.insights.noStory'),
  sent: t('bstories.insights.sent'),
  viewed: t('bstories.insights.viewed'),
  interested: t('bstories.insights.interested'),
  viewings: t('bstories.insights.viewings'),
  howTo:
    t('bstories.insights.howTo'),
  emptyTitle: t('bstories.insights.emptyTitle'),
  emptyBody:
    t('bstories.insights.emptyBody'),
  emptyAction: t('bstories.insights.emptyAction'),
  error: t('bstories.insights.error'),
  retry: t('bstories.insights.retry'),
};
