import { NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import * as resolver from '../audience/story-audience.resolver';
import * as loader from '../matching/matching-clients';
import { MATCHES_MAX, MatchingService } from '../matching/matching.service';

const match = (clientId: string) => ({
  clientId,
  source: 'recorded' as const,
  criteria: [{ key: 'type' as const, met: true }],
  matched: 1,
  stated: 1,
});

function setup() {
  const prisma = {
    companyClient: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'a', name: 'x', internalName: 'أبو فهد', clientIdentity: null },
        { id: 'b', name: 'سارة', internalName: null, clientIdentity: null },
      ]),
    },
  };
  const clients = { companyOf: jest.fn().mockResolvedValue({ id: 'biz' }) };
  return {
    prisma,
    clients,
    service: new MatchingService(
      prisma as unknown as PrismaService,
      clients as unknown as CompanyClientsService,
    ),
  };
}

describe('MatchingService.forListing (D2)', () => {
  let found: jest.SpyInstance;
  let compute: jest.SpyInstance;
  const reaches = (ids: string[], externalClientIds: string[] = []) =>
    compute.mockResolvedValue({
      members: ids.map((clientId) => ({ clientId })),
      externalClientIds,
    });
  beforeEach(() => {
    found = jest.spyOn(loader, 'matchingClients');
    compute = jest.spyOn(resolver, 'computeStoryAudience');
  });
  afterEach(() => jest.restoreAllMocks());

  it('who a story would reach, in order, with names from the book and why', async () => {
    const { prisma, service } = setup();
    // c blocked the business; d is outside the app
    found.mockResolvedValue([match('b'), match('c'), match('a'), match('d')]);
    reaches(['a', 'b'], ['d']);
    const result = await service.forListing('biz', 'prop');
    expect(compute).toHaveBeenCalledWith(prisma, 'biz', {
      mode: 'SELECTED',
      clientIds: ['b', 'c', 'a', 'd'],
    });
    expect(result).toEqual({
      total: 2,
      outsideApp: 1,
      matches: [
        { ...match('b'), name: 'سارة', avatarUrl: null },
        { ...match('a'), name: 'أبو فهد', avatarUrl: null },
      ],
    });
    expect(prisma.companyClient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['b', 'a'] }, companyIdentityId: 'biz' },
      }),
    );
  });

  it('lists the best ones only, counting all', async () => {
    const { service } = setup();
    const ids = Array.from({ length: MATCHES_MAX + 5 }, (_, i) => `c${i}`);
    found.mockResolvedValue(ids.map(match));
    reaches(ids);
    const result = await service.forListing('biz', 'prop');
    expect(result.total).toBe(MATCHES_MAX + 5);
    expect(result.matches).toHaveLength(MATCHES_MAX);
  });

  it('nobody: an empty answer', async () => {
    const { service } = setup();
    found.mockResolvedValue([]);
    await expect(service.forListing('biz', 'prop')).resolves.toEqual({
      total: 0,
      outsideApp: 0,
      matches: [],
    });
    expect(compute).not.toHaveBeenCalled();
  });

  it("someone else's ad, or a customer asking: 404", async () => {
    const { service, clients } = setup();
    found.mockResolvedValue(null);
    await expect(service.forListing('biz', 'prop')).rejects.toThrow(
      NotFoundException,
    );
    clients.companyOf.mockRejectedValue(new NotFoundException());
    found.mockClear();
    await expect(service.forListing('person', 'prop')).rejects.toThrow(
      NotFoundException,
    );
    expect(found).not.toHaveBeenCalled();
  });
});
