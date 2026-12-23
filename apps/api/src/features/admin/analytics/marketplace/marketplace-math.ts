import { BadRequestException } from '@nestjs/common';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';
import { percentChange } from '../../services/dashboard/dashboard-metrics.rules';

export const MARKET_MAX_DAYS = 92;
export const MARKET_DEFAULT_DAYS = 30;
// The places table at area level: the busiest areas only
export const PLACES_AREA_LIMIT = 100;

export const LISTING_TYPES = [
  'SALE',
  'RENT',
  'EXCHANGE',
  'AUCTION',
  'DEAL',
] as const;
export const CLOSE_REASONS = ['SOLD', 'RENTED', 'EXCHANGED', 'OTHER'] as const;
export type CloseReason = (typeof CLOSE_REASONS)[number];

export interface MarketRange {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  today: string;
}

/** The range asked for (Kuwait days, both ends), and the same length before. */
export function resolveMarketRange(
  query: { from?: string; to?: string },
  now = new Date(),
): MarketRange {
  const today = kuwaitDay(now);
  if (query.from && !isDay(query.from))
    throw new BadRequestException('from: تاريخ غير صحيح');
  if (query.to && !isDay(query.to))
    throw new BadRequestException('to: تاريخ غير صحيح');
  const to = query.to && query.to < today ? query.to : today;
  const from = query.from ?? addDays(to, -(MARKET_DEFAULT_DAYS - 1));
  if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
  const length = daysBetween(from, to) + 1;
  if (length > MARKET_MAX_DAYS)
    throw new BadRequestException(
      `أقصى مدة ${MARKET_MAX_DAYS} يوماً في الطلب الواحد`,
    );
  return {
    from,
    to,
    previousFrom: addDays(from, -length),
    previousTo: addDays(from, -1),
    today,
  };
}

export interface Compared {
  current: number;
  previous: number;
  // null when the previous period had none: the page shows «جديد»
  changePct: number | null;
}

export function compared(current: number, previous: number): Compared {
  return { current, previous, changePct: percentChange(current, previous) };
}

/** Rows of (day, n) split into the range and the period before it. */
export function splitByPeriod(
  rows: { day: string; n: number }[],
  range: MarketRange,
): Compared {
  let current = 0;
  let previous = 0;
  for (const r of rows) {
    if (r.day >= range.from && r.day <= range.to) current += r.n;
    else if (r.day >= range.previousFrom && r.day <= range.previousTo)
      previous += r.n;
  }
  return compared(current, previous);
}

export interface MarketDay {
  day: string;
  published: number;
  closings: number;
  // Ads live as the day ended (nightly snapshot); null when none was taken
  // (before the rollup shipped, or today)
  live: number | null;
  partialDay: boolean;
}

export function shapeMarketDays(
  range: MarketRange,
  published: { day: string; n: number }[],
  closings: { day: string; n: number }[],
  live: Map<string, number>,
): MarketDay[] {
  const pub = new Map<string, number>();
  for (const r of published) pub.set(r.day, (pub.get(r.day) ?? 0) + r.n);
  const clo = new Map<string, number>();
  for (const r of closings) clo.set(r.day, (clo.get(r.day) ?? 0) + r.n);
  const out: MarketDay[] = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    out.push({
      day,
      published: pub.get(day) ?? 0,
      closings: clo.get(day) ?? 0,
      live: live.get(day) ?? null,
      partialDay: day === range.today,
    });
  }
  return out;
}

/** One decimal, or null with nothing to measure. */
export function round1(v: number | null | undefined): number | null {
  if (v === null || v === undefined || Number.isNaN(v)) return null;
  return Math.round(v * 10) / 10;
}
