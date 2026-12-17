import type { PrismaService } from '../../../../core/prisma/prisma.service';
import type { FeatureFlagsService } from '../../../feature-flags/feature-flags.service';
import { PriceHistoryService } from '../price-history.service';

function setup({ type = 'OFFICE', enabled = true } = {}) {
  const prisma = {
    identity: {
      findUnique: jest.fn().mockResolvedValue({ type, userId: 'u1' }),
    },
    listingPriceChange: { create: jest.fn(), deleteMany: jest.fn() },
    storyPriceDrop: { deleteMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const service = new PriceHistoryService(
    prisma as unknown as PrismaService,
    {
      isEnabled: jest.fn().mockResolvedValue(enabled),
    } as unknown as FeatureFlagsService,
  );
  const record = (
    before: number | null,
    after: number | null,
    to: 'SALE' | 'RENT' = 'SALE',
  ) =>
    service.record(
      'biz',
      'p1',
      { type: 'SALE', price: before },
      { type: to, price: after },
    );
  return { prisma, record };
}

describe('PriceHistoryService (Business Stories B5)', () => {
  it.each([
    [100, 90],
    // Raises too: lowering one back is no discount
    [90, 100],
  ])('keeps %i → %i', async (before, after) => {
    const { prisma, record } = setup();
    await record(before, after);
    expect(prisma.listingPriceChange.create).toHaveBeenCalledWith({
      data: { propertyId: 'p1', oldPrice: before, newPrice: after },
    });
  });

  it('an edit that keeps the price asks for nothing', async () => {
    const { prisma, record } = setup();
    await record(100, 100);
    expect(prisma.identity.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    [null, 100],
    [100, null],
  ])('%p → %p: nothing to compare', async (before, after) => {
    const { prisma, record } = setup();
    await record(before, after);
    expect(prisma.listingPriceChange.create).not.toHaveBeenCalled();
  });

  it('flag off, or an individual: nothing is written', async () => {
    for (const options of [{ enabled: false }, { type: 'INDIVIDUAL' }]) {
      const { prisma, record } = setup(options);
      await record(100, 90);
      await record(100000, 500, 'RENT');
      expect(prisma.listingPriceChange.create).not.toHaveBeenCalled();
      expect(prisma.$transaction).not.toHaveBeenCalled();
    }
  });

  it('sale turned into rent starts over, and clears its stories’ old price', async () => {
    const { prisma, record } = setup();
    await record(100000, 500, 'RENT');
    expect(prisma.listingPriceChange.create).not.toHaveBeenCalled();
    expect(prisma.listingPriceChange.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: 'p1' },
    });
    expect(prisma.storyPriceDrop.deleteMany).toHaveBeenCalledWith({
      where: { story: { propertyId: 'p1' } },
    });
  });

  it('never fails the edit', async () => {
    const { prisma, record } = setup();
    prisma.listingPriceChange.create.mockRejectedValue(new Error('db'));
    await expect(record(100, 90)).resolves.toBeUndefined();
  });
});
