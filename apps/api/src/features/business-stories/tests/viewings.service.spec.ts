import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { ChatGateway } from '../../chat/chat.gateway';
import type { ChatService } from '../../chat/chat.service';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import * as leadProgress from '../leads/lead-progress';
import { ViewingsService } from '../viewings/viewings.service';

// Tuesday 10:00 Kuwait
const NOW = new Date('2026-12-08T07:00:00.000Z');
const SLOT = '2026-12-08T13:30:00.000Z'; // 16:30 Kuwait
const STORY = '11111111-1111-4111-8111-111111111111';
const actor = { userId: 'cust-user', identityId: 'cust' };
const biz = { userId: 'biz-user', identityId: 'biz' };
const window = {
  weekday: 2,
  startMinute: 960,
  endMinute: 1080,
  slotMinutes: 30,
};

function setup() {
  const prisma = {
    $transaction: jest.fn(),
    // E2: campaign engagement and lead attribution
    $executeRaw: jest.fn().mockResolvedValue(0),
    story: {
      findFirst: jest.fn().mockResolvedValue({
        identityId: 'biz',
        property: { id: 'prop', status: 'ACTIVE', identityId: 'biz' },
      }),
    },
    viewingWindow: {
      findMany: jest.fn().mockResolvedValue([window]),
      deleteMany: jest.fn().mockReturnValue('delete-op'),
      createMany: jest.fn().mockReturnValue('create-op'),
    },
    chatProposal: {
      count: jest.fn().mockResolvedValue(0),
      findMany: jest.fn().mockResolvedValue([]),
    },
    storyEvent: { create: jest.fn().mockResolvedValue({ id: 'ev-1' }) },
    identity: { findUnique: jest.fn().mockResolvedValue({ type: 'OFFICE' }) },
  };
  prisma.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === 'function'
      ? (arg as (tx: typeof prisma) => unknown)(prisma)
      : Promise.resolve(arg),
  );
  const chat = {
    findOrCreateConversation: jest.fn().mockResolvedValue({ id: 'conv-1' }),
    sendMessage: jest.fn().mockResolvedValue({ id: 'm1', countered: null }),
  };
  const gateway = { publishSent: jest.fn() };
  const service = new ViewingsService(
    prisma as unknown as PrismaService,
    chat as unknown as ChatService,
    gateway as unknown as ChatGateway,
  );
  return { prisma, chat, gateway, service };
}

let advance: jest.SpyInstance;
beforeEach(() => {
  advance = jest
    .spyOn(leadProgress, 'advanceLead')
    .mockResolvedValue(undefined as never);
});
afterEach(() => advance.mockRestore());

describe('ViewingsService.slots (B3)', () => {
  it('a live story it may see, not its own account’s', async () => {
    const { prisma, service } = setup();
    await service.slots(actor, STORY, NOW);
    expect(
      (
        prisma.story.findFirst.mock.calls[0] as [
          { where: Record<string, unknown> },
        ]
      )[0].where,
    ).toMatchObject({
      id: STORY,
      status: 'ACTIVE',
      ...storyVisibleWhere('cust'),
      identity: expect.objectContaining({
        userId: { not: 'cust-user' },
      }) as unknown,
    });
  });

  it('free slots of the business, taken ones left out', async () => {
    const { prisma, service } = setup();
    prisma.chatProposal.findMany.mockResolvedValue([
      { scheduledAt: new Date(SLOT) },
    ]);
    const result = await service.slots(actor, STORY, NOW);
    expect(result.available).toBe(true);
    expect(result.days[0].slots).not.toContain(SLOT);
    expect(result.days[0].slots).toContain('2026-12-08T13:00:00.000Z');
    expect(prisma.chatProposal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          viewingBusinessId: 'biz',
          status: { in: ['PENDING', 'ACCEPTED'] },
        }) as unknown,
      }),
    );
  });

  it('no hours set: not available (the app offers the chat)', async () => {
    const { prisma, service } = setup();
    prisma.viewingWindow.findMany.mockResolvedValue([]);
    expect(await service.slots(actor, STORY, NOW)).toEqual({
      available: false,
      days: [],
    });
  });

  it('no listing of the author: 400, closed (B6): 409; a story it may not see: 404', async () => {
    const { prisma, service } = setup();
    prisma.story.findFirst.mockResolvedValueOnce({
      identityId: 'biz',
      property: null,
    });
    await expect(service.slots(actor, STORY, NOW)).rejects.toThrow(
      BadRequestException,
    );
    prisma.story.findFirst.mockResolvedValueOnce({
      identityId: 'biz',
      property: { id: 'prop', status: 'CLOSED', identityId: 'biz' },
    });
    await expect(service.slots(actor, STORY, NOW)).rejects.toThrow(
      ConflictException,
    );
    prisma.story.findFirst.mockResolvedValueOnce(null);
    await expect(service.slots(actor, STORY, NOW)).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('ViewingsService.book (B3)', () => {
  it('a chat appointment linked to the business, story and listing; lead → VIEWING_REQUESTED', async () => {
    const { prisma, chat, gateway, service } = setup();
    const result = await service.book(actor, STORY, SLOT, NOW);
    expect(chat.findOrCreateConversation).toHaveBeenCalledWith(
      'cust-user',
      'cust',
      'biz',
      'prop',
    );
    expect(chat.sendMessage).toHaveBeenCalledWith(
      actor,
      'conv-1',
      {
        type: 'APPOINTMENT',
        proposal: { scheduledAt: SLOT },
        storyId: STORY,
        propertyId: 'prop',
      },
      {
        viewing: {
          businessIdentityId: 'biz',
          storyId: STORY,
          propertyId: 'prop',
        },
      },
    );
    expect(gateway.publishSent).toHaveBeenCalledWith(
      'cust',
      'conv-1',
      { id: 'm1' },
      null,
    );
    expect(prisma.storyEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          kind: 'VIEWING_REQUESTED',
          propertyId: 'prop',
        }) as unknown,
      }),
    );
    expect(advance).toHaveBeenCalledWith(prisma, {
      businessIdentityId: 'biz',
      customerIdentityId: 'cust',
      propertyId: 'prop',
      storyId: STORY,
      to: 'VIEWING_REQUESTED',
      sourceEventId: 'ev-1',
    });
    expect(result).toEqual({ conversationId: 'conv-1', scheduledAt: SLOT });
  });

  it('a time that isn’t one of the slots: 400', async () => {
    const { chat, service } = setup();
    await expect(
      service.book(actor, STORY, '2026-12-08T13:15:00.000Z', NOW),
    ).rejects.toThrow(BadRequestException);
    expect(chat.sendMessage).not.toHaveBeenCalled();
  });

  it('the same slot booked a moment earlier (the unique index): 409', async () => {
    const { chat, prisma, service } = setup();
    chat.sendMessage.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: 'x',
      }),
    );
    await expect(service.book(actor, STORY, SLOT, NOW)).rejects.toThrow(
      new ConflictException('هذا الموعد لم يعد متاحاً'),
    );
    expect(prisma.storyEvent.create).not.toHaveBeenCalled();
  });

  it('one waiting request per customer and business: 409', async () => {
    const { prisma, chat, service } = setup();
    prisma.chatProposal.count.mockResolvedValue(1);
    await expect(service.book(actor, STORY, SLOT, NOW)).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.chatProposal.count).toHaveBeenCalledWith({
      where: {
        viewingBusinessId: 'biz',
        status: 'PENDING',
        message: { senderIdentityId: 'cust' },
      },
    });
    expect(chat.sendMessage).not.toHaveBeenCalled();
  });

  it('no hours set: 409', async () => {
    const { prisma, service } = setup();
    prisma.viewingWindow.findMany.mockResolvedValue([]);
    await expect(service.book(actor, STORY, SLOT, NOW)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe('ViewingsService.availability (B3)', () => {
  it('replaces the weekly hours as a whole', async () => {
    const { prisma, service } = setup();
    await service.setAvailability(biz, {
      slotMinutes: 45,
      windows: [{ weekday: 0, startMinute: 600, endMinute: 720 }],
    });
    expect(prisma.viewingWindow.deleteMany).toHaveBeenCalledWith({
      where: { businessIdentityId: 'biz' },
    });
    expect(prisma.viewingWindow.createMany).toHaveBeenCalledWith({
      data: [
        {
          businessIdentityId: 'biz',
          weekday: 0,
          startMinute: 600,
          endMinute: 720,
          slotMinutes: 45,
        },
      ],
    });
  });

  it('only companies and offices: 404 for an individual', async () => {
    const { prisma, service } = setup();
    prisma.identity.findUnique.mockResolvedValue({ type: 'INDIVIDUAL' });
    await expect(
      service.setAvailability(actor, { slotMinutes: 30, windows: [] }),
    ).rejects.toThrow(NotFoundException);
  });

  it('reads back the windows with the slot length (30 when none)', async () => {
    const { prisma, service } = setup();
    prisma.viewingWindow.findMany.mockResolvedValue([window]);
    expect(await service.availability(biz)).toEqual({
      slotMinutes: 30,
      windows: [{ weekday: 2, startMinute: 960, endMinute: 1080 }],
    });
    prisma.viewingWindow.findMany.mockResolvedValue([]);
    expect(await service.availability(biz)).toEqual({
      slotMinutes: 30,
      windows: [],
    });
  });
});
