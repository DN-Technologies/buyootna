import { HttpException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import type { InterestNotifier } from '../engagement/interest.notifier';
import {
  INTEREST_HOURLY_LIMIT,
  InterestService,
} from '../engagement/interest.service';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const actor = { userId: 'cust-user', identityId: 'cust' };
const STORY = '11111111-1111-4111-8111-111111111111';

const story = (over: Record<string, unknown> = {}) => ({
  id: STORY,
  identityId: 'biz',
  identity: { userId: 'biz-user' },
  property: { id: 'prop', status: 'ACTIVE', identityId: 'biz' },
  ...over,
});

function setup() {
  const prisma = {
    $transaction: jest.fn(),
    // E2: campaign engagement and lead attribution
    $executeRaw: jest.fn().mockResolvedValue(0),
    story: { findFirst: jest.fn().mockResolvedValue(story()) },
    storyEvent: {
      findFirst: jest.fn().mockResolvedValue(null),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: 'ev-1' }),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    lead: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    identity: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'cust',
        type: 'INDIVIDUAL',
        useAccountPhone: true,
        contactPhone: null,
        individualData: { name: 'سارة', avatarUrl: null },
        companyData: null,
        officeData: null,
        user: {
          id: 'cust-user',
          name: null,
          phone: null,
          email: null,
          isDisabled: false,
          isBlocked: false,
        },
      }),
    },
  };
  prisma.$transaction.mockImplementation((fn: (tx: typeof prisma) => unknown) =>
    fn(prisma),
  );
  const notifier = { interested: jest.fn() };
  const service = new InterestService(
    prisma as unknown as PrismaService,
    notifier as unknown as InterestNotifier,
  );
  return { prisma, notifier, service };
}

describe('InterestService.express (C1)', () => {
  it('only on a live story the person may see, not on its own account’s', async () => {
    const { prisma, service } = setup();
    await service.express(actor, STORY, NOW);
    const where = (
      prisma.story.findFirst.mock.calls[0] as [
        { where: Record<string, unknown> },
      ]
    )[0].where;
    expect(where).toMatchObject({
      id: STORY,
      status: 'ACTIVE',
      expiresAt: { gt: NOW },
      ...storyVisibleWhere('cust'),
    });
    expect(where.identity).toMatchObject({ userId: { not: 'cust-user' } });

    prisma.story.findFirst.mockResolvedValue(null);
    await expect(service.express(actor, STORY, NOW)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("in a campaign: the actor counts as engaged, the lead it opened is the campaign's (E2)", async () => {
    const { prisma, service } = setup();
    await service.express(actor, STORY, NOW);
    // Both statements key on the story, the actor and the time
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(2);
    for (const call of prisma.$executeRaw.mock.calls as unknown[][]) {
      expect(call.slice(1)).toEqual(
        expect.arrayContaining([STORY, actor.identityId]),
      );
    }
    const sql = (prisma.$executeRaw.mock.calls as string[][][]).map((c) =>
      c[0].join('?'),
    );
    expect(sql[0]).toContain('INSERT INTO "CampaignViewer"');
    expect(sql[0]).toContain('COALESCE("CampaignViewer"."engagedAt"');
    expect(sql[1]).toContain('UPDATE "Lead"');
    expect(sql[1]).toContain('l."campaignId" IS NULL');
  });

  it('records the event, opens a lead for the listing, tells the business', async () => {
    const { prisma, notifier, service } = setup();
    await expect(service.express(actor, STORY, NOW)).resolves.toEqual({
      interested: true,
    });
    expect(prisma.storyEvent.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        actorIdentityId: 'cust',
        businessIdentityId: 'biz',
        kind: 'INTERESTED',
        propertyId: 'prop',
      },
      select: { id: true },
    });
    expect(prisma.lead.create).toHaveBeenCalledWith({
      data: {
        businessIdentityId: 'biz',
        customerIdentityId: 'cust',
        propertyId: 'prop',
        firstStoryId: STORY,
        status: 'INTERESTED',
        activities: {
          create: { from: null, to: 'INTERESTED', sourceEventId: 'ev-1' },
        },
      },
    });
    expect(notifier.interested).toHaveBeenCalledWith({
      businessIdentityId: 'biz',
      businessUserId: 'biz-user',
      storyId: STORY,
      actorName: 'سارة',
      now: NOW,
    });
  });

  it.each(['CLOSED', 'EXPIRED'])(
    'a listing that is %s (B6): 409, and no lead',
    async (status) => {
      const { prisma, service } = setup();
      prisma.story.findFirst.mockResolvedValue(
        story({ property: { id: 'prop', status, identityId: 'biz' } }),
      );
      await expect(service.express(actor, STORY, NOW)).rejects.toThrow(
        'العقار لم يعد متاحاً',
      );
      expect(prisma.storyEvent.create).not.toHaveBeenCalled();
    },
  );

  it('a listing that is not the author’s any more: a lead about the business', async () => {
    const { prisma, service } = setup();
    prisma.story.findFirst.mockResolvedValue(
      story({ property: { id: 'prop', status: 'ACTIVE', identityId: 'x' } }),
    );
    await service.express(actor, STORY, NOW);
    expect(prisma.lead.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          businessIdentityId: 'biz',
          customerIdentityId: 'cust',
          propertyId: null,
        },
      }),
    );
  });

  it('one lead per customer and listing: another story moves it forward only from VIEWED', async () => {
    const { prisma, service } = setup();
    prisma.lead.findFirst.mockResolvedValue({
      id: 'lead-1',
      status: 'CONVERSATION',
    });
    await service.express(actor, STORY, NOW);
    expect(prisma.lead.create).not.toHaveBeenCalled();
    expect(prisma.lead.update).not.toHaveBeenCalled();

    const b = setup();
    b.prisma.lead.findFirst.mockResolvedValue({
      id: 'lead-1',
      status: 'VIEWED',
    });
    await b.service.express(actor, STORY, NOW);
    expect(b.prisma.lead.update).toHaveBeenCalledWith({
      where: { id: 'lead-1' },
      data: {
        status: 'INTERESTED',
        activities: {
          create: { from: 'VIEWED', to: 'INTERESTED', sourceEventId: 'ev-1' },
        },
      },
    });
  });

  it('repeat-safe: already interested, or a parallel tap won the unique index', async () => {
    const { prisma, notifier, service } = setup();
    prisma.storyEvent.findFirst.mockResolvedValue({ id: 'ev-0' });
    await expect(service.express(actor, STORY, NOW)).resolves.toEqual({
      interested: true,
    });
    expect(prisma.storyEvent.create).not.toHaveBeenCalled();

    const b = setup();
    b.prisma.storyEvent.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'x',
      }),
    );
    await expect(b.service.express(actor, STORY, NOW)).resolves.toEqual({
      interested: true,
    });
    expect(b.notifier.interested).not.toHaveBeenCalled();
    expect(notifier.interested).not.toHaveBeenCalled();
  });

  it(`${INTEREST_HOURLY_LIMIT} an hour per persona, then 429`, async () => {
    const { prisma, service } = setup();
    prisma.storyEvent.count.mockResolvedValue(INTEREST_HOURLY_LIMIT);
    await expect(service.express(actor, STORY, NOW)).rejects.toThrow(
      HttpException,
    );
    expect(prisma.storyEvent.count).toHaveBeenCalledWith({
      where: {
        actorIdentityId: 'cust',
        kind: 'INTERESTED',
        createdAt: { gt: new Date(NOW.getTime() - 3600_000) },
      },
    });
    expect(prisma.storyEvent.create).not.toHaveBeenCalled();
  });
});

describe('InterestService.withdraw (C1)', () => {
  const event = { id: 'ev-1', businessIdentityId: 'biz', propertyId: 'prop' };

  it('deletes the event; the lead goes only if «مهتم» was all it had', async () => {
    const { prisma, service } = setup();
    prisma.storyEvent.findFirst.mockResolvedValue(event);
    prisma.lead.findFirst.mockResolvedValue({
      id: 'lead-1',
      activities: [{ from: null, to: 'INTERESTED', byUserId: null }],
    });
    await expect(service.withdraw(actor, STORY)).resolves.toEqual({
      interested: false,
    });
    expect(prisma.storyEvent.delete).toHaveBeenCalledWith({
      where: { id: 'ev-1' },
    });
    expect(prisma.lead.delete).toHaveBeenCalledWith({
      where: { id: 'lead-1' },
    });
  });

  it('keeps the lead while another «مهتم» on the same listing remains', async () => {
    const { prisma, service } = setup();
    prisma.storyEvent.findFirst.mockResolvedValue(event);
    prisma.storyEvent.count.mockResolvedValue(1);
    await service.withdraw(actor, STORY);
    expect(prisma.lead.findFirst).not.toHaveBeenCalled();
    expect(prisma.lead.delete).not.toHaveBeenCalled();
  });

  it('keeps a lead something else moved (a person, a conversation)', async () => {
    const { prisma, service } = setup();
    prisma.storyEvent.findFirst.mockResolvedValue(event);
    prisma.lead.findFirst.mockResolvedValue({
      id: 'lead-1',
      activities: [
        { from: null, to: 'INTERESTED', byUserId: null },
        { from: 'INTERESTED', to: 'QUALIFIED', byUserId: 'biz-user' },
      ],
    });
    await service.withdraw(actor, STORY);
    expect(prisma.lead.delete).not.toHaveBeenCalled();
  });

  it('nothing to take back: no change', async () => {
    const { prisma, service } = setup();
    await expect(service.withdraw(actor, STORY)).resolves.toEqual({
      interested: false,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('InterestService.interested (C1)', () => {
  it('the author only; anyone else gets 404', async () => {
    const { prisma, service } = setup();
    prisma.story.findFirst.mockResolvedValue(null);
    await expect(service.interested('someone', STORY)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.story.findFirst).toHaveBeenCalledWith({
      where: { id: STORY, identityId: 'someone' },
      select: { id: true },
    });
    expect(prisma.storyEvent.findMany).not.toHaveBeenCalled();
  });
});
