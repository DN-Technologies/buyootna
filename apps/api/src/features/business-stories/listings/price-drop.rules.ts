import { ConflictException } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';

type Db = PrismaClient | Prisma.TransactionClient;

const DAY_MS = 24 * 60 * 60 * 1000;
/** The old price is the lowest the ad had in this long before the drop. */
export const REFERENCE_WINDOW_MS = 30 * DAY_MS;
/** A drop is news for this long. */
export const DROP_FRESH_MS = 7 * DAY_MS;
/** Less than this isn't worth a story. */
export const MIN_DROP = 0.01;

export const PRICE_DROP_TEXT = 'لا يوجد تخفيض حالي على سعر هذا الإعلان';

export interface PriceChange {
  oldPrice: number;
  newPrice: number;
  changedAt: Date;
}

export interface PriceDrop {
  oldPrice: number;
  newPrice: number;
  // Whole percent, at least 1
  percent: number;
}

/**
 * The drop a story may show, or null. The last change must be a recent one
 * down to today's price. The old price is the lowest of the 30 days before
 * it, not just the last one: raising an ad to lower it again shows no
 * discount.
 */
export function priceDropOf(
  changes: PriceChange[],
  price: number | null,
  now: Date,
): PriceDrop | null {
  const ordered = [...changes].sort(
    (a, b) => b.changedAt.getTime() - a.changedAt.getTime(),
  );
  const last = ordered[0];
  if (!last || price === null || price <= 0) return null;
  // Changed since without a record (an admin, a rejected edit): unknown
  if (last.newPrice !== price || last.newPrice >= last.oldPrice) return null;
  const droppedAt = last.changedAt.getTime();
  if (now.getTime() - droppedAt > DROP_FRESH_MS) return null;

  const oldPrice = Math.min(
    ...ordered
      .filter((c) => c.changedAt.getTime() >= droppedAt - REFERENCE_WINDOW_MS)
      .map((c) => c.oldPrice),
  );
  const drop = (oldPrice - price) / oldPrice;
  if (!(drop >= MIN_DROP)) return null;
  // Rounded down: never more than it really is
  return { oldPrice, newPrice: price, percent: Math.floor(drop * 100 + 1e-9) };
}

/** The listing's drop today: its own, live, for sale or rent. */
export async function findPriceDrop(
  db: Db,
  propertyId: string,
  identityId: string,
  now: Date,
): Promise<PriceDrop | null> {
  const listing = await db.property.findFirst({
    where: {
      id: propertyId,
      identityId,
      status: 'ACTIVE',
      type: { in: ['SALE', 'RENT'] },
    },
    select: {
      price: true,
      priceChanges: {
        where: {
          changedAt: {
            gt: new Date(now.getTime() - DROP_FRESH_MS - REFERENCE_WINDOW_MS),
          },
        },
        select: { oldPrice: true, newPrice: true, changedAt: true },
      },
    },
  });
  return listing ? priceDropOf(listing.priceChanges, listing.price, now) : null;
}

/** For publishing a «تخفيض السعر» story: refused when there's none now. */
export async function requirePriceDrop(
  db: Db,
  propertyId: string | undefined,
  identityId: string,
  now: Date,
): Promise<PriceDrop> {
  const drop = propertyId
    ? await findPriceDrop(db, propertyId, identityId, now)
    : null;
  if (!drop) throw new ConflictException(PRICE_DROP_TEXT);
  return drop;
}
