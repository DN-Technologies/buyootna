import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { ChatGateway } from '../../chat/chat.gateway';
import type { ChatService } from '../../chat/chat.service';
import type { QuestionsNotifier } from '../questions/questions.notifier';
import {
  ANSWER_WINDOW_MS,
  QuestionsInboxService,
} from '../questions/questions-inbox.service';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const biz = { userId: 'biz-user', identityId: 'biz' };
const Q = '22222222-2222-4222-8222-222222222222';
const HOUR = 3600_000;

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

const row = (
  over: Record<string, unknown> = {},
  story: Record<string, unknown> = {},
) => ({
  id: Q,
  body: 'كم السعر؟',
  state: 'PENDING',
  answer: null,
  answeredAt: null,
  createdAt: NOW,
  asker: persona('cust', 'سارة'),
  story: {
    id: 'story-1',
    caption: 'شقة',
    status: 'ACTIVE',
    expiresAt: new Date(NOW.getTime() + 5 * HOUR),
    ...story,
  },
  ...over,
});

function setup() {
  const prisma = {
    userBlock: { findMany: jest.fn().mockResolvedValue([]) },
    storyQuestion: {
      findMany: jest.fn().mockResolvedValue([row()]),
      findFirst: jest.fn().mockResolvedValue(row()),
      groupBy: jest.fn().mockResolvedValue([
        { state: 'PENDING', _count: { _all: 3 } },
        { state: 'ANSWERED_PRIVATE', _count: { _all: 1 } },
        { state: 'ANSWERED_PUBLIC', _count: { _all: 2 } },
      ]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      update: jest.fn(),
    },
    story: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    identity: {
      findUnique: jest.fn().mockResolvedValue(persona('biz', 'مكتب النخبة')),
    },
  };
  const chat = {
    findOrCreateConversation: jest.fn().mockResolvedValue({ id: 'conv-1' }),
    sendMessage: jest.fn().mockResolvedValue({ id: 'm1', countered: false }),
  };
  const gateway = { publishSent: jest.fn() };
  const notifier = { answeredPublicly: jest.fn() };
  const service = new QuestionsInboxService(
    prisma as unknown as PrismaService,
    chat as unknown as ChatService,
    gateway as unknown as ChatGateway,
    notifier as unknown as QuestionsNotifier,
  );
  return { prisma, chat, gateway, notifier, service };
}

describe('QuestionsInboxService.inbox (C3)', () => {
  it('its own questions, by tab, newest first, with the asker and counts', async () => {
    const { prisma, service } = setup();
    const page = await service.inbox(biz, { tab: 'PENDING', limit: 20 }, NOW);
    expect(prisma.storyQuestion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          businessIdentityId: 'biz',
          asker: { user: { isDisabled: false, isBlocked: false } },
          state: { in: ['PENDING'] },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 21,
      }),
    );
    expect(page.counts).toEqual({ PENDING: 3, ANSWERED: 3, HIDDEN: 0 });
    expect(page.items[0]).toMatchObject({
      id: Q,
      asker: { identityId: 'cust', name: 'سارة' },
      story: { id: 'story-1', live: true },
      canAnswer: true,
      canAnswerPublicly: true,
    });
    expect(page.nextCursor).toBeNull();
  });

  it('answered = private and public; askers blocked either way are left out', async () => {
    const { prisma, service } = setup();
    prisma.userBlock.findMany.mockResolvedValue([
      { blockerUserId: 'biz-user', blockedUserId: 'x-user' },
    ]);
    await service.inbox(biz, { tab: 'ANSWERED' }, NOW);
    const where = (
      prisma.storyQuestion.findMany.mock.calls[0] as [
        { where: Record<string, unknown> },
      ]
    )[0].where;
    expect(where).toEqual({
      businessIdentityId: 'biz',
      asker: {
        user: {
          isDisabled: false,
          isBlocked: false,
          id: { notIn: ['x-user'] },
        },
      },
      state: { in: ['ANSWERED_PRIVATE', 'ANSWERED_PUBLIC'] },
    });
  });
});

describe('QuestionsInboxService.answer (C3)', () => {
  it('publicly: claimed once, then the asker is told', async () => {
    const { prisma, notifier, chat, service } = setup();
    prisma.storyQuestion.findFirst
      .mockResolvedValueOnce(row())
      .mockResolvedValueOnce(
        row({ state: 'ANSWERED_PUBLIC', answer: '120 ألف', answeredAt: NOW }),
      );
    const view = await service.answer(biz, Q, 'PUBLIC', '120 ألف', NOW);
    expect(prisma.storyQuestion.updateMany).toHaveBeenCalledWith({
      where: { id: Q, state: 'PENDING' },
      data: { state: 'ANSWERED_PUBLIC', answer: '120 ألف', answeredAt: NOW },
    });
    expect(notifier.answeredPublicly).toHaveBeenCalledWith({
      askerIdentityId: 'cust',
      askerUserId: 'cust-user',
      businessIdentityId: 'biz',
      businessName: 'مكتب النخبة',
      storyId: 'story-1',
    });
    expect(chat.sendMessage).not.toHaveBeenCalled();
    expect(view).toMatchObject({ state: 'ANSWERED_PUBLIC', canAnswer: false });
  });

  it('privately: one chat message to the asker quoting the question', async () => {
    const { chat, gateway, notifier, service } = setup();
    await service.answer(biz, Q, 'PRIVATE', 'السعر 120 ألف', NOW);
    expect(chat.findOrCreateConversation).toHaveBeenCalledWith(
      'biz-user',
      'biz',
      'cust',
    );
    expect(chat.sendMessage).toHaveBeenCalledWith(biz, 'conv-1', {
      type: 'TEXT',
      content: 'سؤالك على قصتنا: «كم السعر؟»\n\nالسعر 120 ألف',
    });
    expect(gateway.publishSent).toHaveBeenCalledWith(
      'biz',
      'conv-1',
      { id: 'm1' },
      false,
    );
    expect(notifier.answeredPublicly).not.toHaveBeenCalled();
  });

  it('a private answer that can’t be sent (a block) goes back to waiting', async () => {
    const { prisma, chat, service } = setup();
    chat.findOrCreateConversation.mockRejectedValue(
      new ForbiddenException('blocked'),
    );
    await expect(service.answer(biz, Q, 'PRIVATE', 'نعم', NOW)).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.storyQuestion.updateMany).toHaveBeenLastCalledWith({
      where: { id: Q, state: 'ANSWERED_PRIVATE' },
      data: { state: 'PENDING', answer: null, answeredAt: null },
    });
  });

  it('already answered, or a parallel answer won: 409', async () => {
    const { prisma, service } = setup();
    prisma.storyQuestion.findFirst.mockResolvedValue(
      row({ state: 'ANSWERED_PRIVATE' }),
    );
    await expect(service.answer(biz, Q, 'PUBLIC', 'x', NOW)).rejects.toThrow(
      ConflictException,
    );
    prisma.storyQuestion.findFirst.mockResolvedValue(row());
    prisma.storyQuestion.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.answer(biz, Q, 'PUBLIC', 'x', NOW)).rejects.toThrow(
      ConflictException,
    );
  });

  it('story ended: privately for 7 days, never publicly', async () => {
    const { prisma, chat, service } = setup();
    const ended = row({}, { expiresAt: new Date(NOW.getTime() - HOUR) });
    prisma.storyQuestion.findFirst.mockResolvedValue(ended);
    await expect(service.answer(biz, Q, 'PUBLIC', 'x', NOW)).rejects.toThrow(
      ConflictException,
    );
    await service.answer(biz, Q, 'PRIVATE', 'x', NOW);
    expect(chat.sendMessage).toHaveBeenCalled();

    prisma.storyQuestion.findFirst.mockResolvedValue(
      row({}, { expiresAt: new Date(NOW.getTime() - ANSWER_WINDOW_MS - HOUR) }),
    );
    await expect(service.answer(biz, Q, 'PRIVATE', 'x', NOW)).rejects.toThrow(
      ConflictException,
    );
  });

  it('banned words in the answer are refused before anything changes', async () => {
    const { prisma, service } = setup();
    await expect(
      service.answer(biz, Q, 'PUBLIC', 'يا قحبة', NOW),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.storyQuestion.updateMany).not.toHaveBeenCalled();
  });

  it('another business’s question: 404', async () => {
    const { prisma, service } = setup();
    prisma.storyQuestion.findFirst.mockResolvedValue(null);
    await expect(service.answer(biz, Q, 'PUBLIC', 'x', NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(
      (
        prisma.storyQuestion.findFirst.mock.calls[0] as [
          { where: Record<string, unknown> },
        ]
      )[0].where,
    ).toMatchObject({ id: Q, businessIdentityId: 'biz' });
  });
});

describe('QuestionsInboxService.hide / setEnabled (C3)', () => {
  it('hides (also a public answer); hiding again changes nothing', async () => {
    const { prisma, service } = setup();
    prisma.storyQuestion.findFirst
      .mockResolvedValueOnce(row({ state: 'ANSWERED_PUBLIC' }))
      .mockResolvedValueOnce(row({ state: 'HIDDEN' }));
    expect((await service.hide(biz, Q, NOW)).state).toBe('HIDDEN');
    expect(prisma.storyQuestion.update).toHaveBeenCalledWith({
      where: { id: Q },
      data: { state: 'HIDDEN' },
    });
    prisma.storyQuestion.findFirst.mockResolvedValue(row({ state: 'HIDDEN' }));
    prisma.storyQuestion.update.mockClear();
    await service.hide(biz, Q, NOW);
    expect(prisma.storyQuestion.update).not.toHaveBeenCalled();
  });

  it('opens questions on its own live story only', async () => {
    const { prisma, service } = setup();
    expect(await service.setEnabled(biz, 'story-1', true)).toEqual({
      storyId: 'story-1',
      enabled: true,
    });
    expect(prisma.story.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'story-1',
        identityId: 'biz',
        status: { in: ['PENDING', 'ACTIVE'] },
      },
      data: { questionsEnabled: true },
    });
    prisma.story.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.setEnabled(biz, 'other', false)).rejects.toThrow(
      NotFoundException,
    );
  });
});
