import type { StoryPropertyLink } from '@/features/stories/types';
import { t } from '@/shared/i18n';

/** Business Stories B6 «تم البيع / تم التأجير» (Arabic only for now). */
export const CLOSED_LABEL: Record<NonNullable<StoryPropertyLink['closed']>, string> = {
  SOLD: t('bstories.closing.closedLabel.sold'),
  RENTED: t('bstories.closing.closedLabel.rented'),
  EXCHANGED: t('bstories.closing.closedLabel.exchanged'),
  UNAVAILABLE: t('bstories.closing.closedLabel.unavailable'),
};

export const CLOSING_TEXT = {
  askTitle: t('bstories.closing.askTitle'),
  askHint:
    t('bstories.closing.askHint'),
  other: t('bstories.closing.other'),
  closed: t('bstories.closing.closed'),
  live: (n: number) => t('bstories.closing.live', { count: n }),
  // What keeping them means, by how it was closed
  keptAs: (label: string) => t('bstories.closing.keptAs', { label }),
  celebrate: t('bstories.closing.celebrate'),
  announce: (deal: string) => t('bstories.closing.announce', { deal }),
  keep: t('bstories.closing.keep'),
  remove: (n: number) => t('bstories.closing.remove', { count: n }),
  removed: t('bstories.closing.removed'),
  notNow: t('bstories.closing.notNow'),
  failed: t('bstories.closing.failed'),
};
