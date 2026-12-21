import { BadRequestException } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';

type Db = PrismaClient | Prisma.TransactionClient;

/** Business Stories B8 «فرصة استثمارية». */
export const INVESTMENT_PERIODS = ['MONTHLY', 'YEARLY'] as const;
export type InvestmentPeriod = (typeof INVESTMENT_PERIODS)[number];

/** More than this a year isn't a rent anyone types on purpose. */
export const ANNUAL_RENT_MAX = 100_000_000;

export const INVESTMENT_TEXT = {
  listing: 'اربط القصة بأحد إعلانات البيع النشطة لديك لعرضها كفرصة استثمارية',
  rent: 'الإيجار المتوقع يجب أن يكون رقماً أكبر من صفر',
  tooHigh: 'الإيجار المتوقع كبير جداً',
};

/** The expected rent for a year, from what the author typed (KWD). */
export function annualRentOf(rent: number, period: InvestmentPeriod): number {
  if (!Number.isFinite(rent) || rent <= 0) {
    throw new BadRequestException(INVESTMENT_TEXT.rent);
  }
  const annual = period === 'MONTHLY' ? rent * 12 : rent;
  if (annual > ANNUAL_RENT_MAX) {
    throw new BadRequestException(INVESTMENT_TEXT.tooHigh);
  }
  // Whole fils at most
  return Math.round(annual * 1000) / 1000;
}

/**
 * The yearly gross yield in percent, one decimal, rounded down (never more
 * than it is), from the price shown and the expected rent; null without a
 * price (a hidden or missing one): the story then shows the rent only.
 * Worked out by the server on every read, so it always follows from the
 * price on the card: the app can't send a percent of its own.
 */
export function investmentYield(
  annualRent: number,
  price: number | null | undefined,
): number | null {
  if (typeof price !== 'number' || !(price > 0) || !(annualRent > 0)) {
    return null;
  }
  return Math.floor((annualRent / price) * 1000 + 1e-9) / 10;
}

/**
 * An investment story needs one of the author's own live sale ads (the
 * price comes from it): 400 otherwise.
 */
export async function requireInvestmentListing(
  db: Db,
  propertyId: string | null | undefined,
  identityId: string,
): Promise<void> {
  const listing = propertyId
    ? await db.property.findFirst({
        where: { id: propertyId, identityId, status: 'ACTIVE', type: 'SALE' },
        select: { id: true },
      })
    : null;
  if (!listing) throw new BadRequestException(INVESTMENT_TEXT.listing);
}

/**
 * The rent a year asked for (on the author's own live sale ad), or null
 * without investment figures.
 */
export async function investmentOf(
  db: Db,
  dto: {
    investment?: { rent: number; period: InvestmentPeriod };
    propertyId?: string | null;
  },
  identityId: string,
): Promise<{ annualRent: number } | null> {
  if (!dto.investment) return null;
  await requireInvestmentListing(db, dto.propertyId, identityId);
  return {
    annualRent: annualRentOf(dto.investment.rent, dto.investment.period),
  };
}
