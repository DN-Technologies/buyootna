import {
  BadRequestException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import type { QuestionsNotifier } from '../questions/questions.notifier';
import {
  QUESTIONS_PER_STORY_HOURLY,
  QuestionsService,
} from '../questions/questions.service';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const actor = { userId: 'cust-user', identityId: 'cust' };
const author = { userId: 'biz-user', identityId: 'biz' };
const STORY = '11111111-1111-4111-8111-111111111111';

function setup() {
  const prisma = {
    $transaction: jest.fn().mockResolvedValue([{ id: 'q1' }, {}]),
    // E2: campaign engagement and lead attribution
    $executeRaw: jest.fn().mockResolvedValue(0),
    story: {
      findFirst: jest.fn().mockResolvedValue({
        id: STORY,
        identityId: 'biz',
        questionsEnabled: true,
        propertyId: 'prop',
        identity: { userId: 'biz-user' },
      }),
      findMany: jest.fn().mockResolvedValue([]),
    },
    storyQuestion: {
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockReturnValue('question-op'),
      groupBy: jest.fn().mockResolvedValue([]),
      findMany: jest.fn().mockResolvedValue([]),
    },
    storyEvent: { create: jest.fn().mockReturnValue('event-op') },
  };
  const notifier = { asked: jest.fn() };
  const service = new QuestionsService(
    prisma as unknown as PrismaService,
    notifier as unknown as QuestionsNotifier,
  );
  return { prisma, notifier, service };
}

type Where = { where: Record<string, unknown> };
const whereOf = (fn: jest.Mock): Record<string, unknown> =>
  (fn.mock.calls[0] as [Where])[0].where;

describe('QuestionsService.ask (C3)', () => {
  it('only on a live story the person may see, not its own account’s', async () => {
    const { prisma, service } = setup();
    await service.ask(actor, STORY, 'كم السعر؟', NOW);
    expect(whereOf(prisma.story.findFirst)).toMatchObject({
      id: STORY,
      status: 'ACTIVE',
      expiresAt: { gt: NOW },
      ...storyVisibleWhere('cust'),
      identity: expect.objectContaining({
        userId: { not: 'cust-user' },
      }) as unknown,
    });
  });

  it('saves the question with a QUESTION event, then tells the business', async () => {
    const { prisma, notifier, service } = setup();
    expect(await service.ask(actor, STORY, 'كم السعر؟', NOW)).toEqual({
      id: 'q1',
    });
    expect(prisma.storyQuestion.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        askerIdentityId: 'cust',
        businessIdentityId: 'biz',
        body: 'كم السعر؟',
      },
      select: { id: true },
    });
    expect(prisma.storyEvent.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        actorIdentityId: 'cust',
        businessIdentityId: 'biz',
        kind: 'QUESTION',
        propertyId: 'prop',
      },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      'question-op',
      'event-op',
    ]);
    expect(notifier.asked).toHaveBeenCalledWith({
      businessIdentityId: 'biz',
      businessUserId: 'biz-user',
      now: NOW,
    });
  });

  it('a story it may not see: 404', async () => {
    const { prisma, service } = setup();
    prisma.story.findFirst.mockResolvedValue(null);
    await expect(service.ask(actor, STORY, 'س', NOW)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('questions closed on the story: 409', async () => {
    const { prisma, service } = setup();
    prisma.story.findFirst.mockResolvedValue({
      identityId: 'biz',
      questionsEnabled: false,
      propertyId: null,
      identity: { userId: 'biz-user' },
    });
    await expect(service.ask(actor, STORY, 'س', NOW)).rejects.toMatchObject({
      status: 409,
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('banned words are refused', async () => {
    const { prisma, service } = setup();
    await expect(service.ask(actor, STORY, 'يا قحبة', NOW)).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it(`${QUESTIONS_PER_STORY_HOURLY} an hour on one story, then 429`, async () => {
    const { prisma, service } = setup();
    prisma.storyQuestion.count.mockResolvedValue(QUESTIONS_PER_STORY_HOURLY);
    const error: unknown = await service
      .ask(actor, STORY, 'س', NOW)
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect(whereOf(prisma.storyQuestion.count)).toEqual({
      askerIdentityId: 'cust',
      storyId: STORY,
      createdAt: { gt: new Date(NOW.getTime() - 3600_000) },
    });
  });
});

describe('QuestionsService.forStories (C3)', () => {
  it('open or not, public answers; waiting ones only on its own stories', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany.mockResolvedValue([
      { id: 's-own', identityId: 'biz', questionsEnabled: true },
      { id: 's-other', identityId: 'x', questionsEnabled: false },
    ]);
    prisma.storyQuestion.groupBy.mockResolvedValue([
      { storyId: 's-own', state: 'PENDING', _count: { _all: 2 } },
      { storyId: 's-own', state: 'ANSWERED_PUBLIC', _count: { _all: 1 } },
      { storyId: 's-other', state: 'PENDING', _count: { _all: 4 } },
    ]);
    const { stories } = await service.forStories(
      author,
      ['s-own', 's-other'],
      NOW,
    );
    expect(stories).toEqual([
      {
        storyId: 's-own',
        enabled: true,
        mine: true,
        publicCount: 1,
        pendingCount: 2,
      },
      {
        storyId: 's-other',
        enabled: false,
        mine: false,
        publicCount: 0,
        pendingCount: null,
      },
    ]);
  });

  it('no story ids: nothing asked', async () => {
    const { prisma, service } = setup();
    expect(await service.forStories(actor, [], NOW)).toEqual({ stories: [] });
    expect(prisma.story.findMany).not.toHaveBeenCalled();
  });
});

describe('QuestionsService.publicAnswers (C3)', () => {
  it('never reads or returns anything about the asker', async () => {
    const { prisma, service } = setup();
    prisma.storyQuestion.findMany.mockResolvedValue([
      { id: 'q1', body: 'كم السعر؟', answer: '120 ألف', answeredAt: NOW },
    ]);
    const result = await service.publicAnswers(actor, STORY, NOW);
    expect(result).toEqual({
      items: [
        {
          id: 'q1',
          question: 'كم السعر؟',
          answer: '120 ألف',
          answeredAt: NOW.toISOString(),
        },
      ],
    });
    const args = prisma.storyQuestion.findMany.mock.calls[0] as [
      { select: Record<string, unknown>; where: Record<string, unknown> },
    ];
    expect(Object.keys(args[0].select).sort()).toEqual([
      'answer',
      'answeredAt',
      'body',
      'id',
    ]);
    expect(args[0].where).toEqual({ storyId: STORY, state: 'ANSWERED_PUBLIC' });
    expect(JSON.stringify(result)).not.toMatch(/asker|cust|identity/i);
  });

  it('a story it may not see: 404', async () => {
    const { prisma, service } = setup();
    prisma.story.findFirst.mockResolvedValue(null);
    await expect(service.publicAnswers(actor, STORY, NOW)).rejects.toThrow(
      NotFoundException,
    );
  });
});
