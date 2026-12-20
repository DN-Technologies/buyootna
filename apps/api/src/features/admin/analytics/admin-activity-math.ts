import { addDays, daysBetween } from '../../analytics/activity/kuwait-day';

/** What one SQL row per day gives (counts over ActivityDay, admins left out). */
export interface ActivityCountsRow {
  day: string;
  dauAccounts: number;
  wauAccounts: number;
  mauAccounts: number;
  newAccounts: number;
  dauPersonas: number;
  wauPersonas: number;
  mauPersonas: number;
  newPersonas: number;
  individual: number;
  company: number;
  office: number;
  provider: number;
}

export interface ActivityUnitDay {
  dau: number | null;
  wau: number | null;
  mau: number | null;
  // DAU ÷ MAU, 0..1, only once 28 days of history exist
  stickiness: number | null;
  // Active that day and created that same Kuwait day / earlier
  new: number | null;
  returning: number | null;
}

export interface ActivityDayPoint {
  day: string;
  // False before the first day of history (no data, not zero)
  hasData: boolean;
  // Today in Kuwait: the day isn't over
  partialDay: boolean;
  // The 7 / 28-day window reaches back before history started
  wauComplete: boolean;
  mauComplete: boolean;
  // D5 is open: both units, labelled
  accounts: ActivityUnitDay;
  personas: ActivityUnitDay & {
    byType: {
      INDIVIDUAL: number;
      COMPANY: number;
      OFFICE: number;
      PROVIDER: number;
    } | null;
  };
}

// Rolling windows, Kuwait days, both ends included
export const WAU_DAYS = 7;
export const MAU_DAYS = 28;

const EMPTY_UNIT: ActivityUnitDay = {
  dau: null,
  wau: null,
  mau: null,
  stickiness: null,
  new: null,
  returning: null,
};

const ratio = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 1000 : null;

function unit(
  dau: number,
  wau: number,
  mau: number,
  created: number,
  wauComplete: boolean,
  mauComplete: boolean,
): ActivityUnitDay {
  return {
    dau,
    // A window that reaches before history would undercount: no number
    wau: wauComplete ? wau : null,
    mau: mauComplete ? mau : null,
    stickiness: mauComplete ? ratio(dau, mau) : null,
    new: created,
    returning: dau - created,
  };
}

/**
 * Turns the per-day counts into the endpoint's days: every day of the
 * range, null (not 0) before history starts, WAU / MAU / stickiness only
 * once their whole window is covered by history.
 */
export function shapeActivityDays(
  from: string,
  to: string,
  rows: ActivityCountsRow[],
  historyStartsOn: string | null,
  today: string,
): ActivityDayPoint[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const days: ActivityDayPoint[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const hasData = !!historyStartsOn && day >= historyStartsOn;
    const covered = hasData ? daysBetween(historyStartsOn, day) + 1 : 0;
    const wauComplete = covered >= WAU_DAYS;
    const mauComplete = covered >= MAU_DAYS;
    const r = byDay.get(day);
    if (!hasData) {
      days.push({
        day,
        hasData,
        partialDay: day === today,
        wauComplete,
        mauComplete,
        accounts: { ...EMPTY_UNIT },
        personas: { ...EMPTY_UNIT, byType: null },
      });
      continue;
    }
    const n = (v: number | undefined) => v ?? 0;
    days.push({
      day,
      hasData,
      partialDay: day === today,
      wauComplete,
      mauComplete,
      accounts: unit(
        n(r?.dauAccounts),
        n(r?.wauAccounts),
        n(r?.mauAccounts),
        n(r?.newAccounts),
        wauComplete,
        mauComplete,
      ),
      personas: {
        ...unit(
          n(r?.dauPersonas),
          n(r?.wauPersonas),
          n(r?.mauPersonas),
          n(r?.newPersonas),
          wauComplete,
          mauComplete,
        ),
        byType: {
          INDIVIDUAL: n(r?.individual),
          COMPANY: n(r?.company),
          OFFICE: n(r?.office),
          PROVIDER: n(r?.provider),
        },
      },
    });
  }
  return days;
}
