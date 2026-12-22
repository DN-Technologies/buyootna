import { t } from '@/shared/i18n';

/** Business Stories B7 «وصول مبكر» (Arabic only for now, kept for translation). */
export const EARLY_ACCESS_TEXT = {
  sheetTitle: t('bstories.earlyAccess.sheetTitle'),
  none: t('bstories.earlyAccess.none'),
  hours: (h: number) => t('bstories.earlyAccess.hours', { h }),
  // Composer chip
  chipOff: t('bstories.earlyAccess.chipOff'),
  chipOn: (h: number) => t('bstories.earlyAccess.chipOn', { h }),
  remove: t('bstories.earlyAccess.remove'),
  // Viewer
  exclusive: t('bstories.earlyAccess.exclusive'),
  forEveryoneIn: (h: number) => t('bstories.earlyAccess.forEveryoneIn', { count: h }),
  // Studio «مجدولة»
  withEarlyAccess: t('bstories.earlyAccess.withEarlyAccess'),
  publicCopy: t('bstories.earlyAccess.publicCopy'),
};
