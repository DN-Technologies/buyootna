import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import { callArg } from '../../stories/tests/test-utils';
import {
  assertCampaignDates,
  CAMPAIGN_LIMITS,
  campaignFor,
} from '../campaigns/campaign.rules';
import { CampaignsService } from '../campaigns/campaigns.service';

const NOW = new Date('2026-12-23T10:00:00.000Z');
const HOUR = 3600_000;

const row = (over: Record<string, unknown> = {}) => ({
  id: 'cmp1',
  name: 'عروض الشتاء',
  description: null,
  audienceSpec: null,
  startsAt: null,
  endsAt: null,
  status: 'DRAFT',
  propertyIds: ['p1', 'p2'],
  createdAt: new Date('2026-12-20T10:00:00Z'),
  updatedAt: new Date('2026-12-20T10:00:00Z'),
  _count: { stories: 2 },
  ...over,
});

const listing = (id: string, status = 'ACTIVE') => ({
  id,
  identityId: 'biz',
  type: 'SALE',
  category: 'APARTMENT',
  location: 'السالمية',
  images: [`https://img/${id}.jpg`],
  status,
});

const story = (over: Record<string, unknown> = {}) => ({
  id: 's1',
  status: 'ACTIVE',
  mediaType: 'IMAGE',
  mediaKey: 'stories/biz/s1/media.jpg',
  posterKey: null,
  mediaBucket: null,
  mediaRegion: null,
  mediaDeletedAt: null,
  caption: 'عرض',
  publishedAt: new Date(NOW.getTime() - HOUR),
  publishAt: null,
  expiresAt: new Date(NOW.getTime() + 23 * HOUR),
  ...over,
});

function setup() {
  const prisma = {
    campaign: {
      findMany: jest.fn().mockResolvedValue([row()]),
      findFirst: jest.fn().mockResolvedValue({
        id: 'cmp1',
        status: 'DRAFT',
        startsAt: null,
        endsAt: null,
        propertyIds: ['p1', 'p2'],
      }),
      findUniqueOrThrow: jest.fn().mockResolvedValue(row()),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: 'cmp1' }),
      update: jest.fn().mockResolvedValue({ id: 'cmp1' }),
      delete: jest.fn().mockResolvedValue({ id: 'cmp1' }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    property: {
      findMany: jest
        .fn()
        .mockResolvedValue([listing('p1'), listing('p2', 'CLOSED')]),
      count: jest.fn().mockResolvedValue(0),
    },
    story: {
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((fn: (t: typeof prisma) => unknown) =>
    fn(prisma),
  );
  const companyOf = jest.fn().mockResolvedValue({ id: 'biz', type: 'OFFICE' });
  const media = {
    linksFor: jest.fn().mockResolvedValue({
      mediaUrl: 'https://m',
      posterUrl: 'https://poster',
      urlExpiresAt: new Date(NOW.getTime() + HOUR),
    }),
  };
  const service = new CampaignsService(
    prisma as unknown as PrismaService,
    { companyOf } as unknown as CompanyClientsService,
    media as unknown as StoriesMediaService,
  );
  return { prisma, companyOf, media, service };
}

describe('CampaignsService (Business Stories E1)', () => {
  it('lists its campaigns with their listings (a closed one flagged, a deleted one left out)', async () => {
    const { prisma, companyOf, service } = setup();
    prisma.campaign.findMany.mockResolvedValue([
      row({ propertyIds: ['p1', 'p2', 'gone'] }),
    ]);
    const [c] = await service.list('biz');
    expect(companyOf).toHaveBeenCalledWith('biz');
    expect(callArg<{ where: object }>(prisma.campaign.findMany).where).toEqual({
      businessIdentityId: 'biz',
    });
    // Only its own ads are read
    expect(callArg<{ where: object }>(prisma.property.findMany).where).toEqual({
      id: { in: ['p1', 'p2', 'gone'] },
      identityId: 'biz',
    });
    expect(c).toMatchObject({
      id: 'cmp1',
      name: 'عروض الشتاء',
      status: 'DRAFT',
      storyCount: 2,
      audience: null,
    });
    expect(c.listings.map((l) => [l.id, l.active])).toEqual([
      ['p1', true],
      ['p2', false],
    ]);
  });

  it('counts only its stories that are live, ended or waiting', async () => {
    const { prisma, service } = setup();
    await service.list('biz');
    const select = callArg<{
      select: { _count: { select: { stories: { where: object } } } };
    }>(prisma.campaign.findMany).select;
    expect(select._count.select.stories.where).toEqual({
      status: { in: ['ACTIVE', 'SCHEDULED'] },
    });
  });

  it("another business's campaign is not found", async () => {
    const { prisma, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(null);
    await expect(service.get('biz', 'cmp1')).rejects.toThrow(NotFoundException);
    await expect(service.update('biz', 'cmp1', { name: 'x' })).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.remove('biz', 'cmp1')).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.campaign.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'cmp1', businessIdentityId: 'biz' },
      }),
    );
    expect(prisma.campaign.update).not.toHaveBeenCalled();
    expect(prisma.campaign.delete).not.toHaveBeenCalled();
  });

  it('shows its stories: waiting ones first (soonest first), then the newest', async () => {
    const { prisma, media, service } = setup();
    prisma.story.findMany.mockResolvedValue([
      story({
        id: 'old',
        publishedAt: new Date(NOW.getTime() - 30 * HOUR),
        expiresAt: new Date(NOW.getTime() - 6 * HOUR),
      }),
      story({
        id: 'later',
        status: 'SCHEDULED',
        publishedAt: null,
        publishAt: new Date(NOW.getTime() + 5 * HOUR),
      }),
      story({ id: 'live' }),
      story({
        id: 'soon',
        status: 'SCHEDULED',
        publishedAt: null,
        publishAt: new Date(NOW.getTime() + HOUR),
        mediaType: 'VIDEO',
        posterKey: 'p.jpg',
      }),
      story({
        id: 'purged',
        publishedAt: new Date(NOW.getTime() - 900 * HOUR),
        expiresAt: new Date(NOW.getTime() - 800 * HOUR),
        mediaDeletedAt: NOW,
      }),
    ]);
    const detail = await service.get('biz', 'cmp1', NOW);
    expect(callArg<{ where: object }>(prisma.story.findMany).where).toEqual({
      campaignId: 'cmp1',
      identityId: 'biz',
      status: { in: ['ACTIVE', 'SCHEDULED'] },
    });
    expect(detail.stories.map((s) => [s.id, s.state])).toEqual([
      ['soon', 'SCHEDULED'],
      ['later', 'SCHEDULED'],
      ['live', 'LIVE'],
      ['old', 'ENDED'],
      ['purged', 'ENDED'],
    ]);
    // A video shows its poster; a story whose files are gone has no still
    expect(detail.stories[0].previewUrl).toBe('https://poster');
    expect(detail.stories[2].previewUrl).toBe('https://m');
    expect(detail.stories[4].previewUrl).toBeNull();
    expect(media.linksFor).toHaveBeenCalledTimes(4);
  });

  describe('create', () => {
    it('a draft with its own active listings, the audience (without matches) and dates', async () => {
      const { prisma, service } = setup();
      prisma.property.count.mockResolvedValue(2);
      await service.create('biz', {
        name: 'عروض الشتاء',
        description: '  خصومات  ',
        propertyIds: ['p1', 'p2', 'p1'],
        audience: {
          mode: 'SELECTED',
          listIds: ['l1'],
          match: { propertyId: 'p1', clientIds: ['c1'] },
        },
        startsAt: '2026-12-25T00:00:00.000Z',
        endsAt: '2027-01-15T00:00:00.000Z',
      });
      expect(prisma.property.count).toHaveBeenCalledWith({
        where: {
          id: { in: ['p1', 'p2'] },
          identityId: 'biz',
          status: 'ACTIVE',
        },
      });
      expect(callArg<{ data: object }>(prisma.campaign.create).data).toEqual({
        businessIdentityId: 'biz',
        name: 'عروض الشتاء',
        description: 'خصومات',
        propertyIds: ['p1', 'p2'],
        audienceSpec: { mode: 'SELECTED', listIds: ['l1'] },
        startsAt: new Date('2026-12-25T00:00:00.000Z'),
        endsAt: new Date('2027-01-15T00:00:00.000Z'),
      });
    });

    it('for everyone, no audience is kept', async () => {
      const { prisma, service } = setup();
      await service.create('biz', {
        name: 'x',
        audience: { mode: 'EVERYONE' },
      });
      expect(
        callArg<{ data: object }>(prisma.campaign.create).data,
      ).not.toHaveProperty('audienceSpec');
    });

    it("refuses another business's or a closed listing", async () => {
      const { prisma, service } = setup();
      prisma.property.count.mockResolvedValue(1);
      await expect(
        service.create('biz', { name: 'x', propertyIds: ['p1', 'other'] }),
      ).rejects.toThrow('أحد الإعلانات المختارة غير متاح');
      expect(prisma.campaign.create).not.toHaveBeenCalled();
    });

    it('refuses an end before the start', async () => {
      const { prisma, service } = setup();
      await expect(
        service.create('biz', {
          name: 'x',
          startsAt: '2027-01-15T00:00:00.000Z',
          endsAt: '2026-12-25T00:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.campaign.create).not.toHaveBeenCalled();
    });

    it(`at most ${CAMPAIGN_LIMITS.maxCampaigns} not archived`, async () => {
      const { prisma, service } = setup();
      prisma.campaign.count.mockResolvedValue(CAMPAIGN_LIMITS.maxCampaigns);
      await expect(service.create('biz', { name: 'x' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.campaign.count).toHaveBeenCalledWith({
        where: { businessIdentityId: 'biz', status: { not: 'ARCHIVED' } },
      });
    });
  });

  describe('update', () => {
    it('changes only what is sent; a listing already in it may stay after it closed', async () => {
      const { prisma, service } = setup();
      prisma.property.count.mockResolvedValue(1);
      await service.update('biz', 'cmp1', {
        name: 'عروض الربيع',
        propertyIds: ['p2', 'p3'],
      });
      // p2 is kept (closed since), only p3 is new and checked
      expect(prisma.property.count).toHaveBeenCalledWith({
        where: { id: { in: ['p3'] }, identityId: 'biz', status: 'ACTIVE' },
      });
      expect(callArg<{ data: object }>(prisma.campaign.update).data).toEqual({
        name: 'عروض الربيع',
        propertyIds: ['p2', 'p3'],
      });
    });

    it('null clears the description, the audience and the dates', async () => {
      const { prisma, service } = setup();
      await service.update('biz', 'cmp1', {
        description: null,
        audience: null,
        startsAt: null,
        endsAt: null,
      });
      expect(callArg<{ data: object }>(prisma.campaign.update).data).toEqual({
        description: null,
        audienceSpec: Prisma.DbNull,
        startsAt: null,
        endsAt: null,
      });
    });

    it('checks a new end against the start it keeps', async () => {
      const { prisma, service } = setup();
      prisma.campaign.findFirst.mockResolvedValue({
        id: 'cmp1',
        startsAt: new Date('2027-01-10T00:00:00.000Z'),
        endsAt: null,
        propertyIds: [],
      });
      await expect(
        service.update('biz', 'cmp1', { endsAt: '2027-01-01T00:00:00.000Z' }),
      ).rejects.toThrow('بعد بدايتها');
      expect(prisma.campaign.update).not.toHaveBeenCalled();
    });
  });

  it('delete removes the campaign only (its stories are unlinked by the database), shown again if paused', async () => {
    const { prisma, service } = setup();
    await service.remove('biz', 'cmp1');
    expect(prisma.story.updateMany).toHaveBeenCalledWith({
      where: { campaignId: 'cmp1', campaignPausedAt: { not: null } },
      data: { campaignPausedAt: null },
    });
    expect(prisma.campaign.delete).toHaveBeenCalledWith({
      where: { id: 'cmp1' },
    });
  });
});

describe('E3: actions and states', () => {
  it('the view lists what can be done now', async () => {
    const { prisma, service } = setup();
    prisma.campaign.findUniqueOrThrow.mockResolvedValue(
      row({ status: 'ACTIVE' }),
    );
    const view = await service.get('biz', 'cmp1', NOW);
    expect(view.actions).toEqual(['pause', 'complete']);
  });

  it('«إيقاف مؤقت»: moved only from the state read, its stories hidden', async () => {
    const { prisma, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue({
      id: 'cmp1',
      status: 'ACTIVE',
      startsAt: null,
      endsAt: null,
      propertyIds: [],
    });
    await service.act('biz', 'cmp1', 'pause', NOW);
    expect(prisma.campaign.updateMany).toHaveBeenCalledWith({
      where: { id: 'cmp1', status: 'ACTIVE' },
      data: { status: 'PAUSED' },
    });
    expect(prisma.story.updateMany).toHaveBeenCalledWith({
      where: { campaignId: 'cmp1', campaignPausedAt: null },
      data: { campaignPausedAt: NOW },
    });
  });

  it('an action its state does not offer: 400; changed meanwhile: 409', async () => {
    const { prisma, service } = setup();
    await expect(service.act('biz', 'cmp1', 'pause', NOW)).rejects.toThrow(
      BadRequestException,
    );
    prisma.campaign.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.act('biz', 'cmp1', 'start', NOW)).rejects.toThrow(
      'تغيّرت حالة الحملة',
    );
  });

  it("another business's campaign: 404, nothing moves", async () => {
    const { prisma, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue(null);
    await expect(service.act('biz', 'cmp1', 'start', NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.campaign.updateMany).not.toHaveBeenCalled();
  });

  it('an archived campaign is read only', async () => {
    const { prisma, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue({
      id: 'cmp1',
      status: 'ARCHIVED',
      startsAt: null,
      endsAt: null,
      propertyIds: [],
    });
    await expect(service.update('biz', 'cmp1', { name: 'x' })).rejects.toThrow(
      'مؤرشفة',
    );
    expect(prisma.campaign.update).not.toHaveBeenCalled();
  });
});

describe('campaign rules (E1)', () => {
  it('campaignFor: none asked, none looked up', async () => {
    const db = { campaign: { findFirst: jest.fn() } };
    await expect(
      campaignFor(db as never, undefined, 'biz'),
    ).resolves.toBeNull();
    expect(db.campaign.findFirst).not.toHaveBeenCalled();
  });

  it('campaignFor: its own and not archived', async () => {
    const db = {
      campaign: {
        findFirst: jest
          .fn()
          .mockResolvedValue({ id: 'cmp1', status: 'ACTIVE' }),
      },
    };
    await expect(campaignFor(db as never, 'cmp1', 'biz')).resolves.toEqual({
      id: 'cmp1',
      paused: false,
    });
    db.campaign.findFirst.mockResolvedValue({ id: 'cmp1', status: 'ARCHIVED' });
    await expect(campaignFor(db as never, 'cmp1', 'biz')).rejects.toThrow(
      BadRequestException,
    );
    db.campaign.findFirst.mockResolvedValue(null);
    await expect(campaignFor(db as never, 'cmp1', 'biz')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('campaignFor (E3): a completed one takes no story; a paused one only a scheduled one, held', async () => {
    const db = {
      campaign: {
        findFirst: jest
          .fn()
          .mockResolvedValue({ id: 'cmp1', status: 'COMPLETED' }),
      },
    };
    await expect(
      campaignFor(db as never, 'cmp1', 'biz', 'scheduled'),
    ).rejects.toThrow('انتهت هذه الحملة');
    db.campaign.findFirst.mockResolvedValue({ id: 'cmp1', status: 'PAUSED' });
    await expect(campaignFor(db as never, 'cmp1', 'biz')).rejects.toThrow(
      'متوقفة مؤقتاً',
    );
    await expect(
      campaignFor(db as never, 'cmp1', 'biz', 'scheduled'),
    ).resolves.toEqual({ id: 'cmp1', paused: true });
  });

  it('dates: the end after the start, either may be missing', () => {
    const a = new Date('2026-12-25T00:00:00Z');
    const b = new Date('2027-01-15T00:00:00Z');
    expect(() => assertCampaignDates(a, b)).not.toThrow();
    expect(() => assertCampaignDates(a, null)).not.toThrow();
    expect(() => assertCampaignDates(null, b)).not.toThrow();
    expect(() => assertCampaignDates(b, a)).toThrow(BadRequestException);
    expect(() => assertCampaignDates(a, a)).toThrow(BadRequestException);
  });
});
