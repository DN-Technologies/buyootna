import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { PollsService } from '../polls/polls.service';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const voter = { userId: 'cust-user', identityId: 'cust' };
const author = { userId: 'biz-user', identityId: 'biz' };
const STORY = '11111111-1111-4111-8111-111111111111';

const poll = (over: Record<string, unknown> = {}) => ({
  storyId: STORY,
  question: 'شقة أو فيلا؟',
  options: ['شقة', 'فيلا', 'أرض'],
  showResults: true,
  story: { identityId: 'biz', propertyId: 'prop' },
  ...over,
});

const persona = (id: string, name: string) => ({
  id,
  type: 'INDIVIDUAL',
  useAccountPhone: true,
  contactPhone: null,
  individualData: { name, avatarUrl: null },
  companyData: null,
  officeData: null,
  user: {
    id: `${id}-user`,
    name: null,
    phone: null,
    email: null,
    isDisabled: false,
    isBlocked: false,
  },
});

function setup() {
  const prisma = {
    $transaction: jest.fn().mockResolvedValue([]),
    // E2: campaign engagement and lead attribution
    $executeRaw: jest.fn().mockResolvedValue(0),
    storyPoll: {
      findMany: jest.fn().mockResolvedValue([poll()]),
      findFirst: jest.fn().mockResolvedValue(poll()),
    },
    storyPollVote: {
      create: jest.fn().mockReturnValue('vote-op'),
      findMany: jest.fn().mockResolvedValue([]),
      groupBy: jest.fn().mockResolvedValue([
        { storyId: STORY, option: 0, _count: { _all: 3 } },
        { storyId: STORY, option: 2, _count: { _all: 1 } },
      ]),
    },
    storyEvent: { create: jest.fn().mockReturnValue('event-op') },
  };
  const service = new PollsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

type Where = { where: Record<string, unknown> };
const whereOf = (fn: jest.Mock): Record<string, unknown> =>
  (fn.mock.calls[0] as [Where])[0].where;

describe('PollsService.forStories (B2)', () => {
  it('only polls on the persona’s own stories, or live ones it may see', async () => {
    const { prisma, service } = setup();
    await service.forStories(voter, [STORY], NOW);
    expect(whereOf(prisma.storyPoll.findMany)).toEqual({
      storyId: { in: [STORY] },
      story: {
        OR: [
          { identityId: 'cust', status: { not: 'DELETED' } },
          expect.objectContaining({
            status: 'ACTIVE',
            expiresAt: { gt: NOW },
            ...storyVisibleWhere('cust'),
          }),
        ],
      },
    });
  });

  it('no story ids: nothing asked', async () => {
    const { prisma, service } = setup();
    expect(await service.forStories(voter, [], NOW)).toEqual({ polls: [] });
    expect(prisma.storyPoll.findMany).not.toHaveBeenCalled();
  });

  it('before voting: the answers, no results', async () => {
    const { prisma, service } = setup();
    const { polls } = await service.forStories(voter, [STORY], NOW);
    expect(polls[0]).toEqual({
      storyId: STORY,
      question: 'شقة أو فيلا؟',
      options: ['شقة', 'فيلا', 'أرض'],
      showResults: true,
      mine: false,
      myVote: null,
      total: null,
      counts: null,
    });
    expect(prisma.storyPollVote.groupBy).not.toHaveBeenCalled();
  });

  it('after voting: its vote and the results, counted votes only', async () => {
    const { prisma, service } = setup();
    prisma.storyPollVote.findMany.mockResolvedValue([
      { storyId: STORY, option: 2 },
    ]);
    const { polls } = await service.forStories(voter, [STORY], NOW);
    expect(polls[0]).toMatchObject({
      myVote: 2,
      counts: [3, 0, 1],
      total: 4,
    });
    expect(whereOf(prisma.storyPollVote.groupBy)).toEqual({
      storyId: { in: [STORY] },
      voter: { user: { isDisabled: false, isBlocked: false } },
    });
  });

  it('results hidden by the author: a voter sees only its own vote', async () => {
    const { prisma, service } = setup();
    prisma.storyPoll.findMany.mockResolvedValue([poll({ showResults: false })]);
    prisma.storyPollVote.findMany.mockResolvedValue([
      { storyId: STORY, option: 1 },
    ]);
    const { polls } = await service.forStories(voter, [STORY], NOW);
    expect(polls[0]).toMatchObject({ myVote: 1, counts: null, total: null });
  });

  it('the author always sees the results, hidden from voters or not', async () => {
    const { prisma, service } = setup();
    prisma.storyPoll.findMany.mockResolvedValue([poll({ showResults: false })]);
    const { polls } = await service.forStories(author, [STORY], NOW);
    expect(polls[0]).toMatchObject({
      mine: true,
      myVote: null,
      counts: [3, 0, 1],
      total: 4,
    });
  });
});

describe('PollsService.vote (B2)', () => {
  it('only on a live story it may see, not on its own account’s', async () => {
    const { prisma, service } = setup();
    await service.vote(voter, STORY, 1, NOW);
    const where = whereOf(prisma.storyPoll.findFirst);
    expect(where).toMatchObject({
      storyId: STORY,
      story: {
        status: 'ACTIVE',
        expiresAt: { gt: NOW },
        ...storyVisibleWhere('cust'),
        identity: expect.objectContaining({
          userId: { not: 'cust-user' },
        }) as unknown,
      },
    });
  });

  it('records the vote and a POLL_VOTE event together', async () => {
    const { prisma, service } = setup();
    prisma.storyPollVote.findMany.mockResolvedValue([
      { storyId: STORY, option: 1 },
    ]);
    const view = await service.vote(voter, STORY, 1, NOW);
    expect(prisma.storyPollVote.create).toHaveBeenCalledWith({
      data: { storyId: STORY, voterIdentityId: 'cust', option: 1 },
    });
    expect(prisma.storyEvent.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        actorIdentityId: 'cust',
        businessIdentityId: 'biz',
        kind: 'POLL_VOTE',
        propertyId: 'prop',
      },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(['vote-op', 'event-op']);
    // E2: a vote is engagement with its campaign
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(2);
    expect(view).toMatchObject({ myVote: 1, counts: [3, 0, 1] });
  });

  it('a second vote (or a parallel tap) keeps the first', async () => {
    const { prisma, service } = setup();
    prisma.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: 'x',
      }),
    );
    prisma.storyPollVote.findMany.mockResolvedValue([
      { storyId: STORY, option: 0 },
    ]);
    const view = await service.vote(voter, STORY, 2, NOW);
    expect(view.myVote).toBe(0);
  });

  it('other errors are passed on', async () => {
    const { prisma, service } = setup();
    prisma.$transaction.mockRejectedValue(new Error('db down'));
    await expect(service.vote(voter, STORY, 0, NOW)).rejects.toThrow('db down');
  });

  it('a story it may not see, or with no poll: 404', async () => {
    const { prisma, service } = setup();
    prisma.storyPoll.findFirst.mockResolvedValue(null);
    await expect(service.vote(voter, STORY, 0, NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('an answer the poll doesn’t have is refused', async () => {
    const { prisma, service } = setup();
    prisma.storyPoll.findFirst.mockResolvedValue(
      poll({ options: ['نعم', 'لا'] }),
    );
    await expect(service.vote(voter, STORY, 2, NOW)).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('PollsService.voters (B2)', () => {
  it('the author only: anyone else gets 404', async () => {
    const { prisma, service } = setup();
    prisma.storyPoll.findFirst.mockResolvedValue(null);
    await expect(service.voters('cust', STORY, {})).rejects.toThrow(
      NotFoundException,
    );
    expect(whereOf(prisma.storyPoll.findFirst)).toEqual({
      storyId: STORY,
      story: { identityId: 'cust' },
    });
  });

  it('names and answers, newest first, counted votes only, paged', async () => {
    const { prisma, service } = setup();
    prisma.storyPollVote.findMany.mockResolvedValue([
      {
        option: 1,
        createdAt: NOW,
        voter: persona('p1', 'سارة'),
      },
      {
        option: 0,
        createdAt: NOW,
        voter: persona('p2', 'خالد'),
      },
    ]);
    const page = await service.voters('biz', STORY, { limit: 1 });
    expect(page).toEqual({
      items: [
        {
          identityId: 'p1',
          name: 'سارة',
          avatarUrl: null,
          option: 1,
          at: NOW.toISOString(),
        },
      ],
      nextCursor: 'p1',
    });
    expect(prisma.storyPollVote.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          storyId: STORY,
          voter: { user: { isDisabled: false, isBlocked: false } },
        },
        orderBy: [{ createdAt: 'desc' }, { voterIdentityId: 'desc' }],
        take: 2,
      }),
    );
  });

  it('one answer’s voters, from a cursor', async () => {
    const { prisma, service } = setup();
    await service.voters('biz', STORY, { option: 2, cursor: 'p9' });
    expect(prisma.storyPollVote.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ option: 2 }) as unknown,
        cursor: {
          storyId_voterIdentityId: { storyId: STORY, voterIdentityId: 'p9' },
        },
        skip: 1,
      }),
    );
  });
});
