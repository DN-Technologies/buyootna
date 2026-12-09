/**
 * Business Stories B3: free viewing slots from a business's weekly hours.
 * Kuwait time is UTC+3 all year (no daylight saving), so a fixed offset is
 * exact. Pure functions: viewing-slots.spec.ts covers them.
 */

export const KUWAIT_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** Bookable from this long ahead, up to this many days (today included). */
export const VIEWING_MIN_LEAD_MS = 60 * MINUTE_MS;
export const VIEWING_DAYS_AHEAD = 14;

export interface Window {
  weekday: number;
  startMinute: number;
  endMinute: number;
  slotMinutes: number;
}

export interface ViewingDay {
  // Kuwait date, YYYY-MM-DD
  date: string;
  weekday: number;
  slots: string[];
}

/** Midnight (Kuwait) of the Kuwait day containing `at`, as a UTC instant. */
export function kuwaitDayStart(at: Date): Date {
  const local = at.getTime() + KUWAIT_OFFSET_MS;
  return new Date(local - (local % DAY_MS) - KUWAIT_OFFSET_MS);
}

/** The Kuwait date (YYYY-MM-DD) and weekday (0 = Sunday) of a day start. */
function kuwaitDate(dayStart: Date) {
  const local = new Date(dayStart.getTime() + KUWAIT_OFFSET_MS);
  return {
    date: local.toISOString().slice(0, 10),
    weekday: local.getUTCDay(),
  };
}

/** Every slot start of one day's windows, as UTC instants. */
function slotsOfDay(dayStart: Date, windows: Window[]): Date[] {
  const { weekday } = kuwaitDate(dayStart);
  const out: Date[] = [];
  for (const w of windows) {
    if (w.weekday !== weekday || w.slotMinutes <= 0) continue;
    for (
      let m = w.startMinute;
      m + w.slotMinutes <= w.endMinute;
      m += w.slotMinutes
    ) {
      out.push(new Date(dayStart.getTime() + m * MINUTE_MS));
    }
  }
  return out.sort((a, b) => a.getTime() - b.getTime());
}

/**
 * The next days' free slots: inside the windows, at least an hour ahead,
 * not already taken (waiting or accepted bookings). Days with no free slot
 * are left out.
 */
export function freeSlots(
  windows: Window[],
  taken: Date[],
  now: Date,
  days = VIEWING_DAYS_AHEAD,
): ViewingDay[] {
  const takenSet = new Set(taken.map((t) => t.getTime()));
  const earliest = now.getTime() + VIEWING_MIN_LEAD_MS;
  const first = kuwaitDayStart(now);
  const result: ViewingDay[] = [];
  for (let d = 0; d < days; d++) {
    const dayStart = new Date(first.getTime() + d * DAY_MS);
    const slots = slotsOfDay(dayStart, windows).filter(
      (s) => s.getTime() >= earliest && !takenSet.has(s.getTime()),
    );
    if (slots.length > 0) {
      result.push({
        ...kuwaitDate(dayStart),
        slots: slots.map((s) => s.toISOString()),
      });
    }
  }
  return result;
}

/** Whether `at` is one of the windows' slot starts within the bookable range. */
export function isSlot(windows: Window[], at: Date, now: Date): boolean {
  const t = at.getTime();
  if (t < now.getTime() + VIEWING_MIN_LEAD_MS) return false;
  const last = kuwaitDayStart(now).getTime() + VIEWING_DAYS_AHEAD * DAY_MS;
  if (t >= last) return false;
  return slotsOfDay(kuwaitDayStart(at), windows).some((s) => s.getTime() === t);
}

/** The range the free slots cover, for reading the taken ones. */
export function slotRange(now: Date, days = VIEWING_DAYS_AHEAD) {
  const from = kuwaitDayStart(now);
  return { from, to: new Date(from.getTime() + days * DAY_MS) };
}
