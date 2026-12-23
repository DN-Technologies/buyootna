import { addDays } from '../../../analytics/activity/kuwait-day';

// Longest range one /growth request may ask for, and its default
export const GROWTH_MAX_DAYS = 92;
export const GROWTH_DEFAULT_DAYS = 30;
// Retention heat map: rows are signup weeks, columns W0…W8
export const COHORT_WEEKS = 9;
export const RETENTION_OFFSETS = 8;
// Lifecycle bars: weeks shown
export const LIFECYCLE_WEEKS = 12;
// A social login created this soon after the account is how it signed up
// (auth-registration creates both in one transaction)
export const SOCIAL_SIGNUP_WINDOW_MINUTES = 5;

export const IDENTITY_TYPES = [
  'INDIVIDUAL',
  'COMPANY',
  'OFFICE',
  'PROVIDER',
] as const;
export type GrowthIdentityType = (typeof IDENTITY_TYPES)[number];

export const SIGN_UP_METHODS = ['phone', 'email', 'google', 'apple'] as const;
export type SignUpMethod = (typeof SIGN_UP_METHODS)[number];

/** The Saturday that starts `day`'s week (owner decision D9, provisional). */
export function weekStartOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  // Sunday 0 … Saturday 6: days since the last Saturday
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 1) % 7));
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------- retention

/**
 * A heat-map cell's state:
 * - `final`: the week W+n is over and covered by the activity history
 * - `open`: W+n is this week; the number can still grow
 * - `incomplete`: W+n starts before the history does, so someone active
 *   only before it was missed (the number is a floor)
 * - `future`: W+n hasn't started; no number
 */
export type CohortCellState = 'final' | 'open' | 'incomplete' | 'future';

export interface CohortCell {
  n: number;
  active: number | null;
  // active ÷ cohort size, 0..1
  share: number | null;
  state: CohortCellState;
}

export interface CohortRow {
  weekStart: string;
  // Accounts created that Kuwait week (internal accounts left out)
  size: number;
  cells: CohortCell[];
}

export interface CohortCountRow {
  wk: string;
  n: number;
  size: number;
  active: number;
}

/** The signup weeks the heat map shows: from the history's first week. */
export function cohortWeeks(
  today: string,
  historyStartsOn: string | null,
): string[] {
  if (!historyStartsOn) return [];
  const current = weekStartOf(today);
  const first = weekStartOf(historyStartsOn);
  const weeks: string[] = [];
  for (let i = COHORT_WEEKS - 1; i >= 0; i--) {
    const wk = addDays(current, -7 * i);
    if (wk >= first) weeks.push(wk);
  }
  return weeks;
}

export function cellState(
  cohortWeek: string,
  n: number,
  today: string,
  historyStartsOn: string,
): CohortCellState {
  const week = addDays(cohortWeek, 7 * n);
  const current = weekStartOf(today);
  if (week > current) return 'future';
  if (week < historyStartsOn) return 'incomplete';
  if (week === current) return 'open';
  return 'final';
}

const share = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 1000 : null;

/** SQL counts (one row per cohort × n) into the heat map's rows. */
export function shapeCohorts(
  weeks: string[],
  rows: CohortCountRow[],
  today: string,
  historyStartsOn: string | null,
): CohortRow[] {
  if (!historyStartsOn) return [];
  const byKey = new Map(rows.map((r) => [`${r.wk}:${r.n}`, r]));
  return weeks.map((weekStart) => {
    const size = byKey.get(`${weekStart}:0`)?.size ?? 0;
    const cells: CohortCell[] = [];
    for (let n = 0; n <= RETENTION_OFFSETS; n++) {
      const state = cellState(weekStart, n, today, historyStartsOn);
      const active =
        state === 'future'
          ? null
          : (byKey.get(`${weekStart}:${n}`)?.active ?? 0);
      cells.push({
        n,
        active,
        share: active === null ? null : share(active, size),
        state,
      });
    }
    return { weekStart, size, cells };
  });
}

/**
 * Average share per column over the cohorts whose cell is final, weighted
 * by cohort size (so a cohort of 2 doesn't swing it); null with none.
 */
export function averageRetention(cohorts: CohortRow[]): (number | null)[] {
  return Array.from({ length: RETENTION_OFFSETS + 1 }, (_, n) => {
    let size = 0;
    let active = 0;
    for (const c of cohorts) {
      const cell = c.cells[n];
      if (cell.state !== 'final' || cell.active === null || c.size === 0)
        continue;
      size += c.size;
      active += cell.active;
    }
    return share(active, size);
  });
}

// ---------------------------------------------------------------- lifecycle

export interface LifecycleCountRow {
  wk: string;
  new: number;
  returning: number;
  resurrecting: number;
  dormant: number;
}

export interface LifecycleWeek {
  weekStart: string;
  new: number;
  returning: number;
  resurrecting: number;
  dormant: number;
  // The week before is covered by the history, so «resurrecting» and
  // «dormant» aren't guesses
  complete: boolean;
  // This week, still in progress
  partial: boolean;
}

export function lifecycleWeeks(today: string): string[] {
  const current = weekStartOf(today);
  return Array.from({ length: LIFECYCLE_WEEKS }, (_, i) =>
    addDays(current, -7 * (LIFECYCLE_WEEKS - 1 - i)),
  );
}

export function shapeLifecycle(
  weeks: string[],
  rows: LifecycleCountRow[],
  today: string,
  historyStartsOn: string | null,
): LifecycleWeek[] {
  const byWeek = new Map(rows.map((r) => [r.wk, r]));
  const current = weekStartOf(today);
  return weeks
    .filter((wk) => !!historyStartsOn && addDays(wk, 6) >= historyStartsOn)
    .map((weekStart) => {
      const r = byWeek.get(weekStart);
      return {
        weekStart,
        new: r?.new ?? 0,
        returning: r?.returning ?? 0,
        resurrecting: r?.resurrecting ?? 0,
        dormant: r?.dormant ?? 0,
        complete:
          !!historyStartsOn && addDays(weekStart, -7) >= historyStartsOn,
        partial: weekStart === current,
      };
    });
}

// ---------------------------------------------------------------- growth

export interface GrowthDayRow {
  day: string;
  accounts: number;
  INDIVIDUAL: number;
  COMPANY: number;
  OFFICE: number;
  PROVIDER: number;
}

export interface GrowthDay {
  day: string;
  newAccounts: number;
  newPersonas: Record<GrowthIdentityType, number>;
  // Today in Kuwait: the day isn't over
  partialDay: boolean;
}

export function shapeGrowthDays(
  from: string,
  to: string,
  rows: GrowthDayRow[],
  today: string,
): GrowthDay[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const out: GrowthDay[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const r = byDay.get(day);
    out.push({
      day,
      newAccounts: r?.accounts ?? 0,
      newPersonas: {
        INDIVIDUAL: r?.INDIVIDUAL ?? 0,
        COMPANY: r?.COMPANY ?? 0,
        OFFICE: r?.OFFICE ?? 0,
        PROVIDER: r?.PROVIDER ?? 0,
      },
      partialDay: day === today,
    });
  }
  return out;
}
