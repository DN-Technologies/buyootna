import { t } from '@/shared/i18n';

/** Business Stories F3 «جدولة» (Arabic only for now, kept for translation). */
export const SCHEDULE_TEXT = {
  // Composer
  button: t('bstories.scheduling.button'),
  sheetTitle: t('bstories.scheduling.sheetTitle'),
  pickDay: t('bstories.scheduling.pickDay'),
  pickHour: t('bstories.scheduling.pickHour'),
  pickMinute: t('bstories.scheduling.pickMinute'),
  kuwaitTime: t('bstories.scheduling.kuwaitTime'),
  hint: t('bstories.scheduling.hint'),
  confirm: (when: string) => t('bstories.scheduling.confirm', { when }),
  remove: t('bstories.scheduling.remove'),
  chip: (when: string) => t('bstories.scheduling.chip', { when }),
  publishLabel: t('bstories.scheduling.publishLabel'),
  scheduled: t('bstories.scheduling.scheduled'),
  // Studio «مجدولة»
  section: t('bstories.scheduling.section'),
  sectionHint: t('bstories.scheduling.sectionHint'),
  failedBadge: t('bstories.scheduling.failedBadge'),
  rowLabel: (when: string) => t('bstories.scheduling.rowLabel', { when }),
  storyTitle: t('bstories.scheduling.storyTitle'),
  failedTitle: t('bstories.scheduling.failedTitle'),
  failedHint: t('bstories.scheduling.failedHint'),
  changeTime: t('bstories.scheduling.changeTime'),
  cancel: t('bstories.scheduling.cancel'),
  cancelConfirmTitle: t('bstories.scheduling.cancelConfirmTitle'),
  cancelConfirmBody: t('bstories.scheduling.cancelConfirmBody'),
  cancelYes: t('bstories.scheduling.cancelYes'),
  keep: t('bstories.scheduling.keep'),
  dismiss: t('bstories.scheduling.dismiss'),
  newStory: t('bstories.scheduling.newStory'),
  cancelled: t('bstories.scheduling.cancelled'),
  moved: t('bstories.scheduling.moved'),
  failed: t('bstories.scheduling.failed'),
  // What it goes out with
  withListing: t('bstories.scheduling.withListing'),
  withAudience: t('bstories.scheduling.withAudience'),
  withPoll: t('bstories.scheduling.withPoll'),
  withQuestions: t('bstories.scheduling.withQuestions'),
  withPriceDrop: t('bstories.scheduling.withPriceDrop'),
};

/** Sunday first (0 = Sunday), as Date.getUTCDay(). */
export const WEEKDAYS = [
  t('time.weekday.sunday'),
  t('time.weekday.monday'),
  t('time.weekday.tuesday'),
  t('time.weekday.wednesday'),
  t('time.weekday.thursday'),
  t('time.weekday.friday'),
  t('time.weekday.saturday'),
];
