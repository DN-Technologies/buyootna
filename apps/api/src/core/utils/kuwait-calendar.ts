/**
 * Calendar boundaries in Kuwait time, whatever the server's own clock is set
 * to. Kuwait is UTC+3 all year (no daylight saving), so a fixed offset is
 * exact. Every value returned is the UTC instant the Kuwait period starts.
 */

export const KUWAIT_TIME_ZONE = 'Asia/Kuwait';
const KUWAIT_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The day a week starts on (0 = Sunday … 6 = Saturday). Saturday is usual
 * in Kuwait. PROVISIONAL: owner decision D9 (Saturday or Sunday) is still
 * open in the Super Admin plan; change it here only.
 */
export const WEEK_START_DAY = 6;
export const WEEK_START_NAME = 'SATURDAY' as const;

// The Kuwait wall-clock time, read through the UTC getters
function kuwaitWallClock(at: Date): Date {
  return new Date(at.getTime() + KUWAIT_OFFSET_MS);
}

/** Midnight in Kuwait, `daysAgo` days before the day `now` falls on. */
export function kuwaitDayStart(now: Date, daysAgo = 0): Date {
  const local = kuwaitWallClock(now);
  return new Date(
    Date.UTC(
      local.getUTCFullYear(),
      local.getUTCMonth(),
      local.getUTCDate() - daysAgo,
    ) - KUWAIT_OFFSET_MS,
  );
}

/** The start of the Kuwait week (see WEEK_START_DAY), `weeksAgo` back. */
export function kuwaitWeekStart(now: Date, weeksAgo = 0): Date {
  const dayStart = kuwaitDayStart(now);
  const weekday = kuwaitWallClock(dayStart).getUTCDay();
  const intoWeek = (weekday - WEEK_START_DAY + 7) % 7;
  return new Date(dayStart.getTime() - (intoWeek + weeksAgo * 7) * DAY_MS);
}

/**
 * The 1st of the Kuwait month, `monthsAgo` months back (negative: ahead,
 * so `kuwaitMonthStart(now, -1)` is where this month ends).
 */
export function kuwaitMonthStart(now: Date, monthsAgo = 0): Date {
  const local = kuwaitWallClock(now);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - monthsAgo, 1) -
      KUWAIT_OFFSET_MS,
  );
}

/** The Kuwait calendar month an instant falls in: year and 0-based month. */
export function kuwaitYearMonth(at: Date): { year: number; month: number } {
  const local = kuwaitWallClock(at);
  return { year: local.getUTCFullYear(), month: local.getUTCMonth() };
}
