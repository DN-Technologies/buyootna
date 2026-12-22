import { t } from '@/shared/i18n';

/** Business Stories B3 «حجز معاينة» (Arabic only for now, kept for translation). */
export const VIEWINGS_TEXT = {
  // Viewer
  button: t('bstories.viewings.button'),
  sheetTitle: t('bstories.viewings.sheetTitle'),
  pickDay: t('bstories.viewings.pickDay'),
  pickTime: t('bstories.viewings.pickTime'),
  kuwaitTime: t('bstories.viewings.kuwaitTime'),
  confirm: (when: string) => t('bstories.viewings.confirm', { when }),
  pickFirst: t('bstories.viewings.pickFirst'),
  requestHint: t('bstories.viewings.requestHint'),
  sent: t('bstories.viewings.sent'),
  failed: t('bstories.viewings.failed'),
  noHours: t('bstories.viewings.noHours'),
  noSlots: t('bstories.viewings.noSlots'),
  chatInstead: t('bstories.viewings.chatInstead'),
  loadFailed: t('bstories.viewings.loadFailed'),
  retry: t('bstories.viewings.retry'),
  // Business settings
  menu: t('bstories.viewings.menu'),
  hoursTitle: t('bstories.viewings.hoursTitle'),
  hoursHint: t('bstories.viewings.hoursHint'),
  slotLength: t('bstories.viewings.slotLength'),
  minutes: (n: number) => t('bstories.viewings.minutes', { n }),
  from: t('bstories.viewings.from'),
  to: t('bstories.viewings.to'),
  off: t('bstories.viewings.off'),
  save: t('bstories.viewings.save'),
  saved: t('bstories.viewings.saved'),
  saveFailed: t('bstories.viewings.saveFailed'),
  endBeforeStart: t('bstories.viewings.endBeforeStart'),
};

/** Sunday first, like the API (0 = Sunday). */
export const WEEKDAYS = [
  t('time.weekday.sunday'),
  t('time.weekday.monday'),
  t('time.weekday.tuesday'),
  t('time.weekday.wednesday'),
  t('time.weekday.thursday'),
  t('time.weekday.friday'),
  t('time.weekday.saturday'),
];

export const SLOT_LENGTHS = [15, 30, 45, 60, 90, 120];

/** «16:30» from minutes after midnight. */
export function clock(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const KUWAIT_OFFSET_MS = 3 * 60 * 60 * 1000;

/** A slot's Kuwait clock time («16:30»), whatever the phone's zone. */
export function slotClock(iso: string): string {
  const local = new Date(new Date(iso).getTime() + KUWAIT_OFFSET_MS);
  return clock(local.getUTCHours() * 60 + local.getUTCMinutes());
}

/** «الثلاثاء 8/12» for a day of the strip. */
export function dayLabel(date: string, weekday: number): string {
  const [, month, day] = date.split('-').map(Number);
  return `${WEEKDAYS[weekday]} ${day}/${month}`;
}
