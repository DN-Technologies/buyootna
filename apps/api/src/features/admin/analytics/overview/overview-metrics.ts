/**
 * The overview's rollup metrics (MetricDaily.metric) and the small pure
 * rules around them (super-admin plan, D5 and F1).
 */
export const METRIC = {
  // Accounts created that Kuwait day
  accountsNew: 'accounts.new',
  // Accounts with an authenticated request that day (ActivityDay)
  dau: 'activity.dau',
  // Accounts active in the 28 days ending that day; only once 28 days of
  // ActivityDay history exist
  mau: 'activity.mau',
  // Ads live (ACTIVE, not hidden) as the day ended: a snapshot
  listingsLive: 'listings.live',
  // Chats opened that day that have at least one message
  conversationsStarted: 'conversations.started',
  // Paid invoices (KWD) by paidAt, split by product
  revenue: 'revenue',
} as const;

export type MetricKey = (typeof METRIC)[keyof typeof METRIC];

// Flows rebuilt from the business tables each night for these days
export const RECOMPUTE_DAYS = 3;
// How far back a missing day is filled in (12 months of revenue + compare)
export const BACKFILL_DAYS = 400;

export const REVENUE_PRODUCTS = [
  'plan',
  'feature',
  'company',
  'other',
] as const;
export type RevenueProduct = (typeof REVENUE_PRODUCTS)[number];

export const MAU_WINDOW_DAYS = 28;

/** Mean of the values present, one decimal; null when there are none. */
export function mean(values: (number | null | undefined)[]): number | null {
  const present = values.filter((v): v is number => typeof v === 'number');
  if (present.length === 0) return null;
  return (
    Math.round((present.reduce((a, b) => a + b, 0) / present.length) * 10) / 10
  );
}

/** Trailing 7-day mean per day (fewer days at the start); null where no value. */
export function trailingMean(
  values: (number | null)[],
  window = 7,
): (number | null)[] {
  return values.map((v, i) =>
    v === null ? null : mean(values.slice(Math.max(0, i - window + 1), i + 1)),
  );
}

/** The Saturday a Kuwait day's week starts on (WEEK_START_DAY, D9 provisional). */
export function weekStartOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  // Sunday 0 … Saturday 6: days since the last Saturday
  const back = (d.getUTCDay() + 1) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/**
 * The live-ads snapshot rows: the total (no dimension), then the same
 * split by listing type and by governorate ('none' when it has none).
 */
export function listingsLiveRows(
  groups: { type: string; governorate: string | null; value: number }[],
): { dimKey: string; dimValue: string; value: number }[] {
  const byType = new Map<string, number>();
  const byGovernorate = new Map<string, number>();
  let total = 0;
  for (const g of groups) {
    total += g.value;
    byType.set(g.type, (byType.get(g.type) ?? 0) + g.value);
    const gov = g.governorate ?? 'none';
    byGovernorate.set(gov, (byGovernorate.get(gov) ?? 0) + g.value);
  }
  return [
    { dimKey: '', dimValue: '', value: total },
    ...[...byType].map(([dimValue, value]) => ({
      dimKey: 'type',
      dimValue,
      value,
    })),
    ...[...byGovernorate].map(([dimValue, value]) => ({
      dimKey: 'governorate',
      dimValue,
      value,
    })),
  ];
}
