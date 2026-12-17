import { ConflictException } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';

import { priceDropOf, requirePriceDrop } from '../listings/price-drop.rules';

const NOW = new Date('2026-12-17T10:00:00.000Z');
const change = (oldPrice: number, newPrice: number, daysAgo: number) => ({
  oldPrice,
  newPrice,
  changedAt: new Date(NOW.getTime() - daysAgo * 24 * 60 * 60 * 1000),
});

describe('priceDropOf (B5)', () => {
  it('a drop: the price it had, and how much', () => {
    expect(priceDropOf([change(100000, 85000, 1)], 85000, NOW)).toEqual({
      oldPrice: 100000,
      newPrice: 85000,
      percent: 15,
    });
  });

  it('never rounds the discount up', () => {
    expect(priceDropOf([change(1000, 801, 0)], 801, NOW)?.percent).toBe(19);
    expect(priceDropOf([change(100, 71, 0)], 71, NOW)?.percent).toBe(29);
  });

  it('raised and lowered back: no discount', () => {
    expect(
      priceDropOf([change(100, 200, 2), change(200, 100, 1)], 100, NOW),
    ).toBeNull();
    // Nor more than the real part of it
    expect(
      priceDropOf([change(100, 200, 2), change(200, 90, 1)], 90, NOW),
    ).toMatchObject({ oldPrice: 100, percent: 10 });
  });

  it('several drops: against the lowest before the last one', () => {
    expect(
      priceDropOf([change(100, 95, 3), change(95, 90, 1)], 90, NOW)?.oldPrice,
    ).toBe(95);
  });

  it('what it cost over 30 days before the drop doesn’t count', () => {
    expect(
      priceDropOf([change(50, 100, 40), change(100, 80, 1)], 80, NOW)?.oldPrice,
    ).toBe(100);
  });

  it.each([
    ['no change', [], 100],
    ['the last one went up', [change(100, 80, 2), change(80, 90, 1)], 90],
    ['today’s price isn’t the recorded one', [change(100, 80, 1)], 70],
    ['under 1%', [change(1000, 995, 1)], 995],
    ['over a week old', [change(100, 80, 8)], 80],
    ['no price now', [change(100, 80, 1)], null],
  ])('%s: none', (_why, changes, price) => {
    expect(priceDropOf(changes, price, NOW)).toBeNull();
  });
});

describe('requirePriceDrop', () => {
  const db = (listing: unknown) => {
    const findFirst = jest.fn().mockResolvedValue(listing);
    return {
      findFirst,
      db: { property: { findFirst } } as unknown as PrismaClient,
    };
  };

  it('only the author’s own live ad, for sale or rent', async () => {
    const t = db({ price: 80, priceChanges: [change(100, 80, 1)] });
    await expect(requirePriceDrop(t.db, 'p1', 'biz', NOW)).resolves.toEqual({
      oldPrice: 100,
      newPrice: 80,
      percent: 20,
    });
    expect(t.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'p1',
          identityId: 'biz',
          status: 'ACTIVE',
          type: { in: ['SALE', 'RENT'] },
        },
      }),
    );
  });

  it('no listing linked, not its own, or no drop now: refused', async () => {
    const t = db(null);
    await expect(requirePriceDrop(t.db, undefined, 'biz', NOW)).rejects.toThrow(
      ConflictException,
    );
    await expect(requirePriceDrop(t.db, 'p1', 'biz', NOW)).rejects.toThrow(
      ConflictException,
    );
  });
});
