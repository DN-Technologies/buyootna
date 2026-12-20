import { NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import { reachableUserWhere } from '../audience/reachable-user';
import * as resolver from '../audience/story-audience.resolver';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { MatchingInsightsController } from '../matching/matching-insights.controller';
import {
  INSIGHTS_MAX_LIVE,
  MatchingInsightsService,
} from '../matching/matching-insights.service';

const NOW = new Date('2026-12-20T12:00:00Z');
const ad = (id: string, over: object = {}) => ({
  id,
  location: 'السالمية',
  status: 'ACTIVE',
  type: 'SALE',
  category: 'APARTMENT',
  governorateId: 'hawally',
  areaId: null,
  price: 100,
  beds: 3,
  ...over,
});
const client = (id: string, preference: object | null) => ({
  id,
  clientIdentityId: `p-${id}`,
  createdAt: NOW,
  preference: preference && {
    intent: null,
    categories: [],
    governorateIds: [],
    areaIds: [],
    budgetMin: null,
    budgetMax: null,
    bedsMin: null,
    ...preference,
  },
});
const story = (
  id: string,
  propertyId: string | null,
  people: string[],
  at = NOW,
) => ({
  id,
  propertyId,
  publishedAt: at,
  audienceMembers: people.map((viewerIdentityId) => ({ viewerIdentityId })),
});

function setup() {
  const prisma = {
    story: { findMany: jest.fn().mockResolvedValue([]) },
    property: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
    },
    companyClient: { findMany: jest.fn().mockResolvedValue([]) },
    preferenceShare: { findMany: jest.fn().mockResolvedValue([]) },
    alert: { findMany: jest.fn().mockResolvedValue([]) },
    storyView: { findMany: jest.fn().mockResolvedValue([]) },
    storyEvent: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const clients = {
    companyOf: jest.fn().mockResolvedValue({ id: 'biz', userId: 'owner' }),
  };
  return {
    prisma,
    clients,
    service: new MatchingInsightsService(
      prisma as unknown as PrismaService,
      clients as unknown as CompanyClientsService,
    ),
  };
}

describe('MatchingInsightsService (D3)', () => {
  let compute: jest.SpyInstance;
  beforeEach(() => {
    compute = jest
      .spyOn(resolver, 'computeStoryAudience')
      .mockImplementation((_db, _biz, choice) =>
        Promise.resolve({
          members: (choice.clientIds ?? []).map((clientId) => ({ clientId })),
        } as never),
      );
  });
  afterEach(() => jest.restoreAllMocks());

  it('the routes sit behind the business-stories flag', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, MatchingInsightsController),
    ).toContain(BusinessStoriesGuard);
  });

  it('nothing yet: an empty answer, and nobody is looked up', async () => {
    const { prisma, service } = setup();
    await expect(service.forBusiness('biz', NOW)).resolves.toEqual({
      days: 30,
      liveTotal: 0,
      liveChecked: 0,
      listings: [],
    });
    expect(prisma.companyClient.findMany).not.toHaveBeenCalled();
    expect(prisma.storyView.findMany).not.toHaveBeenCalled();
    expect(prisma.storyEvent.findMany).not.toHaveBeenCalled();
  });

  it('a customer asking: 404, and nothing is read', async () => {
    const { prisma, clients, service } = setup();
    clients.companyOf.mockRejectedValue(new NotFoundException());
    await expect(service.forBusiness('person', NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.story.findMany).not.toHaveBeenCalled();
  });

  it("who an ad suits now, on what; not who a story can't reach", async () => {
    const { prisma, service } = setup();
    prisma.property.findMany.mockResolvedValue([
      ad('x'),
      ad('rent', { type: 'RENT' }),
    ]);
    prisma.property.count.mockResolvedValue(2);
    prisma.companyClient.findMany.mockResolvedValue([
      client('a', { intent: 'SALE', governorateIds: ['hawally'], bedsMin: 5 }),
      client('b', { intent: 'SALE', budgetMax: 200 }),
      client('blocked', { intent: 'SALE' }),
      client('silent', null),
    ]);
    compute.mockResolvedValue({
      members: [{ clientId: 'a' }, { clientId: 'b' }],
    });
    const { listings } = await service.forBusiness('biz', NOW);
    expect(compute).toHaveBeenCalledWith(prisma, 'biz', {
      mode: 'SELECTED',
      clientIds: ['a', 'b', 'blocked'],
    });
    // The rental suits nobody and was sent to nobody: not listed
    expect(listings).toEqual([
      {
        listing: {
          id: 'x',
          type: 'SALE',
          category: 'APARTMENT',
          location: 'السالمية',
          active: true,
        },
        matched: 2,
        criteria: [
          { key: 'type', met: 2, stated: 2 },
          { key: 'location', met: 1, stated: 1 },
          { key: 'price', met: 1, stated: 1 },
          { key: 'beds', met: 0, stated: 1 },
        ],
        engagement: null,
      },
    ]);
  });

  it('what the stories brought, as counts with nobody named', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany.mockResolvedValue([story('s', 'x', ['p1', 'p2'])]);
    prisma.property.findMany.mockResolvedValue([ad('x')]);
    prisma.storyView.findMany.mockResolvedValue([
      { storyId: 's', viewerIdentityId: 'p1' },
      { storyId: 's', viewerIdentityId: 'by-hand' },
    ]);
    prisma.storyEvent.findMany.mockResolvedValue([
      { storyId: 's', actorIdentityId: 'p1', kind: 'INTERESTED' },
      { storyId: 's', actorIdentityId: 'p1', kind: 'VIEWING_REQUESTED' },
    ]);
    const result = await service.forBusiness('biz', NOW);
    expect(result.listings[0]).toMatchObject({
      matched: 0,
      engagement: {
        stories: 1,
        sent: 2,
        viewed: 1,
        interested: 1,
        viewings: 1,
      },
    });
    expect(JSON.stringify(result)).not.toMatch(/p1|p2|by-hand/);
  });

  it('reads its own stories and ads only, 30 days, reachable matches', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany.mockResolvedValue([story('s', 'old', ['p1'])]);
    await service.forBusiness('biz', NOW);
    const matched = {
      reason: 'match',
      viewer: { user: reachableUserWhere('owner') },
    };
    expect(prisma.story.findMany).toHaveBeenCalledWith({
      where: {
        identityId: 'biz',
        status: 'ACTIVE',
        publishedAt: { gte: new Date('2026-11-20T12:00:00Z') },
        audienceMembers: { some: matched },
      },
      select: expect.objectContaining({
        audienceMembers: {
          where: matched,
          select: { viewerIdentityId: true },
        },
      }) as unknown,
    });
    expect(prisma.property.findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { identityId: 'biz', status: 'ACTIVE' },
        take: INSIGHTS_MAX_LIVE,
      }),
    );
    expect(prisma.property.findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: { id: { in: ['old'] }, identityId: 'biz' },
      }),
    );
  });

  it('closed ads keep their results; deleted ones go together, last', async () => {
    const { prisma, service } = setup();
    const at = (day: number) => new Date(Date.UTC(2026, 11, day));
    prisma.story.findMany.mockResolvedValue([
      story('s1', null, ['p1'], at(19)),
      // No longer the business's
      story('s2', 'moved', ['p2'], at(19)),
      story('s3', 'closed', ['p1'], at(10)),
      story('s4', 'x', ['p1'], at(12)),
    ]);
    prisma.property.findMany
      .mockResolvedValueOnce([ad('x')])
      .mockResolvedValueOnce([ad('closed', { status: 'CLOSED' })]);
    const { listings } = await service.forBusiness('biz', NOW);
    expect(listings.map((l) => l.listing?.id ?? null)).toEqual([
      'x',
      'closed',
      null,
    ]);
    expect(listings[1]).toMatchObject({
      matched: null,
      criteria: [],
      listing: { active: false },
    });
    expect(listings[2]).toMatchObject({
      matched: null,
      engagement: { stories: 2, sent: 2 },
    });
  });
});
