import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { ChatGateway } from '../../chat/chat.gateway';
import type { ChatService } from '../../chat/chat.service';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { DetailsService, detailsMessage } from '../engagement/details.service';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const actor = { userId: 'cust-user', identityId: 'cust' };
const STORY = '11111111-1111-4111-8111-111111111111';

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
    storyEvent: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'ev-1' }),
    },
    identity: {
      findUniqueOrThrow: jest.fn().mockResolvedValue({
        type: 'INDIVIDUAL',
        useAccountPhone: true,
        contactPhone: null,
        user: { phone: '96655502' },
      }),
    },
    lead: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  prisma.$transaction.mockImplementation((fn: (tx: typeof prisma) => unknown) =>
    fn(prisma),
  );
  const chat = {
    findOrCreateConversation: jest.fn().mockResolvedValue({ id: 'conv-1' }),
    sendMessage: jest
      .fn()
      .mockResolvedValue({ id: 'm-1', type: 'TEXT', content: 'x' }),
  };
  const gateway = { publishSent: jest.fn() };
  const service = new DetailsService(
    prisma as unknown as PrismaService,
    chat as unknown as ChatService,
    gateway as unknown as ChatGateway,
  );
  return { prisma, chat, gateway, service };
}

describe('detailsMessage (C2)', () => {
  it('the topics, the note and the number, one per line', () => {
    expect(
      detailsMessage(['PRICE', 'VIEWING', 'PRICE'], '  عاجل ', '96655502'),
    ).toBe(
      'طلب تفاصيل\nالمطلوب: السعر، المعاينة\nملاحظة: عاجل\nللتواصل: \u206696655502\u2069',
    );
    expect(detailsMessage(['OTHER'], '  ', null)).toBe(
      'طلب تفاصيل\nالمطلوب: أخرى',
    );
  });
});

describe('DetailsService.request (C2)', () => {
  it('one chat message with the story and listing, published, then event + lead', async () => {
    const { prisma, chat, gateway, service } = setup();
    await expect(
      service.request(
        actor,
        STORY,
        { topics: ['PRICE'], note: 'هل يوجد خصم؟' },
        NOW,
      ),
    ).resolves.toEqual({ conversationId: 'conv-1', sent: true });

    const where = (
      prisma.story.findFirst.mock.calls[0] as [
        { where: Record<string, unknown> },
      ]
    )[0].where;
    expect(where).toMatchObject({ id: STORY, ...storyVisibleWhere('cust') });
    expect(where.identity).toMatchObject({ userId: { not: 'cust-user' } });
    expect(chat.findOrCreateConversation).toHaveBeenCalledWith(
      'cust-user',
      'cust',
      'biz',
      'prop',
    );
    expect(chat.sendMessage).toHaveBeenCalledWith(actor, 'conv-1', {
      type: 'TEXT',
      content:
        'طلب تفاصيل\nالمطلوب: السعر\nملاحظة: هل يوجد خصم؟\nللتواصل: \u206696655502\u2069',
      storyId: STORY,
      propertyId: 'prop',
    });
    expect(gateway.publishSent).toHaveBeenCalledWith(
      'cust',
      'conv-1',
      { id: 'm-1', type: 'TEXT', content: 'x' },
      undefined,
    );
    expect(prisma.storyEvent.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        actorIdentityId: 'cust',
        businessIdentityId: 'biz',
        kind: 'DETAILS_REQUESTED',
        propertyId: 'prop',
      },
      select: { id: true },
    });
    expect(prisma.lead.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'CONVERSATION',
          propertyId: 'prop',
        }) as object,
      }),
    );
  });

  it('the number only when shared', async () => {
    const { chat, service } = setup();
    await service.request(
      actor,
      STORY,
      { topics: ['LOCATION'], sharePhone: false },
      NOW,
    );
    expect(chat.sendMessage).toHaveBeenCalledWith(
      actor,
      'conv-1',
      expect.objectContaining({ content: 'طلب تفاصيل\nالمطلوب: الموقع' }),
    );
  });

  it('the same request within a minute only opens the chat again', async () => {
    const { prisma, chat, gateway, service } = setup();
    prisma.storyEvent.findFirst.mockResolvedValue({ id: 'ev-0' });
    await expect(
      service.request(actor, STORY, { topics: ['PRICE'] }, NOW),
    ).resolves.toEqual({
      conversationId: 'conv-1',
      sent: false,
    });
    expect(prisma.storyEvent.findFirst).toHaveBeenCalledWith({
      where: {
        storyId: STORY,
        actorIdentityId: 'cust',
        kind: 'DETAILS_REQUESTED',
        createdAt: { gt: new Date(NOW.getTime() - 60_000) },
      },
      select: { id: true },
    });
    expect(chat.sendMessage).not.toHaveBeenCalled();
    expect(gateway.publishSent).not.toHaveBeenCalled();
  });

  it('a story the person may not see: 404; no active listing of the author: 400', async () => {
    const a = setup();
    a.prisma.story.findFirst.mockResolvedValue(null);
    await expect(
      a.service.request(actor, STORY, { topics: ['PRICE'] }, NOW),
    ).rejects.toThrow(NotFoundException);
    for (const property of [
      null,
      { id: 'prop', status: 'CLOSED', identityId: 'someone-else' },
      { id: 'prop', status: 'ACTIVE', identityId: 'someone-else' },
    ]) {
      const b = setup();
      b.prisma.story.findFirst.mockResolvedValue({
        identityId: 'biz',
        property,
      });
      await expect(
        b.service.request(actor, STORY, { topics: ['PRICE'] }, NOW),
      ).rejects.toThrow(BadRequestException);
      expect(b.chat.findOrCreateConversation).not.toHaveBeenCalled();
    }
  });

  it('a closed listing (B6): 409, and no chat is opened', async () => {
    const { prisma, chat, service } = setup();
    prisma.story.findFirst.mockResolvedValue({
      identityId: 'biz',
      property: { id: 'prop', status: 'CLOSED', identityId: 'biz' },
    });
    await expect(
      service.request(actor, STORY, { topics: ['PRICE'] }, NOW),
    ).rejects.toThrow('العقار لم يعد متاحاً');
    expect(chat.findOrCreateConversation).not.toHaveBeenCalled();
  });

  it('a refusal from chat (blocked, unavailable) sends nothing and records nothing', async () => {
    const { prisma, chat, gateway, service } = setup();
    chat.sendMessage.mockRejectedValue(new Error('blocked'));
    await expect(
      service.request(actor, STORY, { topics: ['PRICE'] }, NOW),
    ).rejects.toThrow('blocked');
    expect(gateway.publishSent).not.toHaveBeenCalled();
    expect(prisma.storyEvent.create).not.toHaveBeenCalled();
  });
});
