import { NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import * as resolver from '../audience/story-audience.resolver';
import { PriceDropsService } from '../listings/price-drops.service';

const NOW = new Date('2026-12-17T10:00:00.000Z');
const biz = { identityId: 'biz' };
const dropped = {
  price: 80,
  priceChanges: [{ oldPrice: 100, newPrice: 80, changedAt: NOW }],
};
const like = { type: 'SALE', category: 'APARTMENT', governorateId: 'hawally' };

function setup() {
  const prisma = {
    property: {
      findFirst: jest
        .fn()
        .mockResolvedValueOnce(like)
        .mockResolvedValueOnce(dropped),
      findMany: jest.fn().mockResolvedValue([{ id: 'p1' }, { id: 'p2' }]),
    },
    lead: {
      findMany: jest.fn().mockResolvedValue([{ customerIdentityId: 'cust-1' }]),
    },
    companyClient: { findMany: jest.fn().mockResolvedValue([{ id: 'c1' }]) },
  };
  return {
    prisma,
    service: new PriceDropsService(prisma as unknown as PrismaService),
  };
}

describe('PriceDropsService.suggestion (B5)', () => {
  let compute: jest.SpyInstance;
  beforeEach(() => {
    compute = jest
      .spyOn(resolver, 'computeStoryAudience')
      .mockResolvedValue({ members: [{ clientId: 'c1' }] } as never);
  });
  afterEach(() => compute.mockRestore());

  it('the drop, and its own clients who asked about the ad or one like it', async () => {
    const { prisma, service } = setup();
    await expect(service.suggestion(biz, 'p1', NOW)).resolves.toEqual({
      drop: { oldPrice: 100, newPrice: 80, percent: 20 },
      interestedClientIds: ['c1'],
    });
    expect(prisma.property.findMany).toHaveBeenCalledWith({
      where: { identityId: 'biz', ...like },
      select: { id: true },
    });
    expect(prisma.lead.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          businessIdentityId: 'biz',
          propertyId: { in: ['p1', 'p2'] },
          status: { notIn: ['CONVERTED', 'LOST'] },
        },
      }),
    );
    expect(prisma.companyClient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          companyIdentityId: 'biz',
          clientIdentityId: { in: ['cust-1'] },
        },
      }),
    );
  });

  it('a client who blocked the business isn’t counted', async () => {
    const { service } = setup();
    compute.mockResolvedValue({ members: [] });
    expect(
      (await service.suggestion(biz, 'p1', NOW)).interestedClientIds,
    ).toEqual([]);
  });

  it('an ad with no governorate is alike to nothing but itself', async () => {
    const { prisma, service } = setup();
    prisma.property.findFirst
      .mockReset()
      .mockResolvedValueOnce({ ...like, governorateId: null })
      .mockResolvedValueOnce(dropped);
    await service.suggestion(biz, 'p1', NOW);
    expect(prisma.property.findMany).not.toHaveBeenCalled();
  });

  it('no drop: no one is looked up; someone else’s ad: 404', async () => {
    const { prisma, service } = setup();
    prisma.property.findFirst
      .mockReset()
      .mockResolvedValueOnce(like)
      .mockResolvedValueOnce({ ...dropped, price: 100 })
      .mockResolvedValueOnce(null);
    await expect(service.suggestion(biz, 'p1', NOW)).resolves.toEqual({
      drop: null,
      interestedClientIds: [],
    });
    expect(prisma.lead.findMany).not.toHaveBeenCalled();
    await expect(service.suggestion(biz, 'p9', NOW)).rejects.toThrow(
      NotFoundException,
    );
  });
});
