import { t } from '@/shared/i18n';

import { WEEKDAYS } from './strings';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
// Kuwait is UTC+3 all year (no daylight saving)
const KUWAIT_OFFSET_MS = 3 * 60 * MINUTE_MS;

/** The server's limits (it checks them again): 5 minutes to 30 days ahead. */
export const SCHEDULE_MIN_LEAD_MS = 5 * MINUTE_MS;
export const SCHEDULE_MAX_AHEAD_MS = 30 * DAY_MS;
/** The minutes offered in an hour. */
export const SCHEDULE_MINUTES = [0, 15, 30, 45];

/** A Kuwait calendar day: «2026-12-22», and its weekday (0 = Sunday). */
export interface KuwaitDay {
  date: string;
  weekday: number;
}

const kuwait = (ms: number) => new Date(ms + KUWAIT_OFFSET_MS);
const pad = (n: number) => String(n).padStart(2, '0');

function dayOf(ms: number): KuwaitDay {
  const k = kuwait(ms);
  return {
    date: `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}`,
    weekday: k.getUTCDay(),
  };
}

/** UTC ms of a Kuwait day's midnight plus `minute` minutes. */
export function kuwaitTime(date: string, minute: number): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) - KUWAIT_OFFSET_MS + minute * MINUTE_MS;
}

/** The ISO time to send for a Kuwait day and minute of the day. */
export const toPublishAt = (date: string, minute: number) =>
  new Date(kuwaitTime(date, minute)).toISOString();

const allowed = (ms: number, now: number) =>
  ms >= now + SCHEDULE_MIN_LEAD_MS && ms <= now + SCHEDULE_MAX_AHEAD_MS;

/** Minutes of the day (every 15) that can be picked on that day. */
export function minutesOn(date: string, now: number): number[] {
  const out: number[] = [];
  for (let minute = 0; minute < 24 * 60; minute += 15) {
    if (allowed(kuwaitTime(date, minute), now)) out.push(minute);
  }
  return out;
}

/** The Kuwait days with at least one time left, today first. */
export function scheduleDays(now: number): KuwaitDay[] {
  const days: KuwaitDay[] = [];
  for (let i = 0; i <= 30; i++) {
    const day = dayOf(now + i * DAY_MS);
    if (minutesOn(day.date, now).length) days.push(day);
  }
  return days;
}

/** «19:30» from minutes after midnight. */
export const clock = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;

/** «اليوم», «غداً», else «الثلاثاء 22/12». */
export function dayLabel(day: KuwaitDay, now: number): string {
  const today = dayOf(now).date;
  const tomorrow = dayOf(now + DAY_MS).date;
  if (day.date === today) return t('time.today');
  if (day.date === tomorrow) return t('bstories.scheduling.tomorrow');
  const [, month, d] = day.date.split('-').map(Number);
  return `${WEEKDAYS[day.weekday]} ${d}/${month}`;
}

/** A time as the author reads it, in Kuwait time: «غداً 19:30». */
export function whenLabel(iso: string, now: number): string {
  const ms = new Date(iso).getTime();
  const k = kuwait(ms);
  return `${dayLabel(dayOf(ms), now)} ${clock(k.getUTCHours() * 60 + k.getUTCMinutes())}`;
}

/** Its Kuwait day and minute of the day, to open the picker on it. */
export function partsOf(iso: string): { date: string; minute: number } {
  const ms = new Date(iso).getTime();
  const k = kuwait(ms);
  return { date: dayOf(ms).date, minute: k.getUTCHours() * 60 + k.getUTCMinutes() };
}

/** How long until then, short: «بعد 25 د», «بعد 3 س», «بعد 2 يوم». */
export function countdown(iso: string, now: number): string {
  const left = new Date(iso).getTime() - now;
  if (left <= MINUTE_MS) return t('time.justNow');
  const minutes = Math.round(left / MINUTE_MS);
  if (minutes < 60) return t('bstories.scheduling.inMinutes', { n: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t('bstories.scheduling.inHours', { n: hours });
  return t('bstories.scheduling.inDays', { n: Math.round(hours / 24) });
}
