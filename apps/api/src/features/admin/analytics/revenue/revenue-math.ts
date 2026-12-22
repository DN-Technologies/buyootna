import { BadRequestException } from '@nestjs/common';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';

export const REVENUE_DEFAULT_DAYS = 30;
export const REVENUE_MAX_DAYS = 366;
export const REVENUE_MONTHS = 12;

// What an invoice paid for, the same split as «الاشتراكات والفواتير»
// (admin-billing-list.service getInvoices `kind`)
export const PRODUCTS = ['AD_PLAN', 'FEATURE_AD', 'COMPANY_PLAN'] as const;
export type Product = (typeof PRODUCTS)[number];

export interface RevenueRange {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
}

/** Kuwait days, both ends included; the previous period has the same length. */
export function resolveRevenueRange(
  query: { from?: string; to?: string },
  now = new Date(),
): RevenueRange {
  const today = kuwaitDay(now);
  if (query.from && !isDay(query.from))
    throw new BadRequestException('from: تاريخ غير صحيح');
  if (query.to && !isDay(query.to))
    throw new BadRequestException('to: تاريخ غير صحيح');
  const to = query.to && query.to < today ? query.to : today;
  const from = query.from ?? addDays(to, -(REVENUE_DEFAULT_DAYS - 1));
  if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
  const length = daysBetween(from, to) + 1;
  if (length > REVENUE_MAX_DAYS)
    throw new BadRequestException(
      `أقصى مدة ${REVENUE_MAX_DAYS} يوماً في الطلب الواحد`,
    );
  return {
    from,
    to,
    previousFrom: addDays(from, -length),
    previousTo: addDays(from, -1),
  };
}

/** The 12 Kuwait months ending with `to`'s month, oldest first: 'YYYY-MM'. */
export function monthsEnding(to: string, count = REVENUE_MONTHS): string[] {
  const [y, m] = to.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

/** KWD has 3 decimals (fils); floats summed in SQL drift past that. */
export const kwd = (v: number | null | undefined): number =>
  Math.round((Number(v) || 0) * 1000) / 1000;

export const ratio = (part: number, whole: number): number | null =>
  whole > 0 ? Math.round((part / whole) * 1000) / 1000 : null;
