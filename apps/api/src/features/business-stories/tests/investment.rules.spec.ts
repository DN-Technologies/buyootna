import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { StoryInvestmentDto } from '../investment/investment.dto';
import {
  annualRentOf,
  investmentOf,
  investmentYield,
  requireInvestmentListing,
} from '../investment/investment.rules';

describe('Business Stories B8 «فرصة استثمارية»: the figures', () => {
  it('a monthly rent counts twelve times a year; a yearly one as it is', () => {
    expect(annualRentOf(500, 'MONTHLY')).toBe(6000);
    expect(annualRentOf(6000, 'YEARLY')).toBe(6000);
    expect(annualRentOf(333.333, 'MONTHLY')).toBe(3999.996);
  });

  it('no rent, a negative one or an absurd one is refused', () => {
    expect(() => annualRentOf(0, 'YEARLY')).toThrow(BadRequestException);
    expect(() => annualRentOf(-5, 'MONTHLY')).toThrow(BadRequestException);
    expect(() => annualRentOf(Number.NaN, 'MONTHLY')).toThrow(
      BadRequestException,
    );
    expect(() => annualRentOf(10_000_000, 'MONTHLY')).toThrow('كبير جداً');
  });

  it('the yield is rent ÷ price, one decimal, never rounded up', () => {
    expect(investmentYield(6000, 100_000)).toBe(6);
    expect(investmentYield(6000, 85_000)).toBe(7); // 7.0588…
    expect(investmentYield(9999, 85_000)).toBe(11.7); // 11.763…
    expect(investmentYield(7, 100)).toBe(7); // floating point: not 6.9
    expect(investmentYield(40_000, 100_000)).toBe(40); // shown; the app asks first
  });

  it('without a price there is no yield', () => {
    expect(investmentYield(6000, null)).toBeNull();
    expect(investmentYield(6000, undefined)).toBeNull();
    expect(investmentYield(6000, 0)).toBeNull();
    expect(investmentYield(0, 100_000)).toBeNull();
  });

  it('needs one of the author’s own live sale ads', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    const db = { property: { findFirst } } as never;
    await expect(requireInvestmentListing(db, 'p1', 'biz')).rejects.toThrow(
      BadRequestException,
    );
    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 'p1', identityId: 'biz', status: 'ACTIVE', type: 'SALE' },
      select: { id: true },
    });
    await expect(requireInvestmentListing(db, null, 'biz')).rejects.toThrow(
      BadRequestException,
    );
    findFirst.mockResolvedValue({ id: 'p1' });
    await expect(
      requireInvestmentListing(db, 'p1', 'biz'),
    ).resolves.toBeUndefined();
  });

  it('nothing asked: nothing read', async () => {
    const findFirst = jest.fn();
    const db = { property: { findFirst } } as never;
    await expect(
      investmentOf(db, { propertyId: 'p1' }, 'biz'),
    ).resolves.toBeNull();
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('the body: a positive rent (3 decimals at most) and a period', () => {
    const errors = (body: object) =>
      validateSync(plainToInstance(StoryInvestmentDto, body)).map(
        (e) => e.property,
      );
    expect(errors({ rent: 500, period: 'MONTHLY' })).toEqual([]);
    expect(errors({ rent: '6000', period: 'YEARLY' })).toEqual([]);
    expect(errors({ rent: 0, period: 'MONTHLY' })).toEqual(['rent']);
    expect(errors({ rent: 1.2345, period: 'MONTHLY' })).toEqual(['rent']);
    expect(errors({ rent: 500, period: 'WEEKLY' })).toEqual(['period']);
    // A percent of its own is not part of the body
    expect(
      Object.keys(
        plainToInstance(StoryInvestmentDto, { rent: 1, period: 'YEARLY' }),
      ),
    ).not.toContain('yieldPct');
  });
});
