import { latinDigits } from '@/shared/utils/latinDigits';

/** Business Stories B8 «فرصة استثمارية». */
export type InvestmentPeriod = 'MONTHLY' | 'YEARLY';

export interface InvestmentDraft {
  rent: number;
  period: InvestmentPeriod;
}

/** What the server sends on the story's card: estimates, never guaranteed. */
export interface InvestmentFigures {
  annualRent: number;
  yieldPct: number | null;
  isEstimate: true;
}

/** Above this the author is asked to check the figures before adding them. */
export const HIGH_YIELD_PCT = 30;

/** The server's own limit for a year's rent. */
export const ANNUAL_RENT_MAX = 100_000_000;

export function annualRentOf(d: InvestmentDraft): number {
  return d.period === 'MONTHLY' ? d.rent * 12 : d.rent;
}

/**
 * The yield as the server works it out (rent a year ÷ price, one decimal,
 * rounded down), for the composer's preview only: the story shows the
 * server's figure. Null without a price.
 */
export function yieldPctOf(annualRent: number, price: number | null | undefined): number | null {
  if (typeof price !== 'number' || !(price > 0) || !(annualRent > 0)) return null;
  return Math.floor((annualRent / price) * 1000 + 1e-9) / 10;
}

/** The typed rent as a number, or null when it isn't a usable one. */
export function parseRent(text: string): number | null {
  const clean = latinDigits(text).replace(/[,\s٬]/g, '');
  if (!/^\d+(\.\d{1,3})?$/.test(clean)) return null;
  const n = Number(clean);
  return n > 0 ? n : null;
}

export function readyInvestment(text: string, period: InvestmentPeriod): InvestmentDraft | null {
  const rent = parseRent(text);
  if (rent === null) return null;
  const draft = { rent, period };
  return annualRentOf(draft) <= ANNUAL_RENT_MAX ? draft : null;
}
