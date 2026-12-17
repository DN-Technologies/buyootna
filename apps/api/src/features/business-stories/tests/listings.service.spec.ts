import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { ChatGateway } from '../../chat/chat.gateway';
import type { ChatService } from '../../chat/chat.service';
import type { ChatProposalsService } from '../../chat/services/chat-proposals.service';
import type { PropertiesService } from '../../properties/properties.service';
import type { StoriesService } from '../../stories/stories.service';
import {
  dealReason,
  ListingsService,
  VIEWING_CLOSED_MESSAGE,
} from '../listings/listings.service';

const NOW = new Date('2026-12-17T10:00:00.000Z');
const biz = { userId: 'biz-user', identityId: 'biz' };

function setup(type = 'SALE') {
  const prisma = {
    property: { findFirst: jest.fn().mockResolvedValue({ type }) },
    listingClosing: { upsert: jest.fn() },
    chatProposal: { findMany: jest.fn().mockResolvedValue([]) },
    story: {
      count: jest.fn().mockResolvedValue(2),
      findMany: jest.fn().mockResolvedValue([{ id: 's1' }, { id: 's2' }]),
    },
  };
  const properties = { close: jest.fn().mockResolvedValue({}) };
  const stories = { remove: jest.fn() };
  const chat = {
    sendMessage: jest.fn().mockResolvedValue({ id: 'm9', countered: null }),
  };
  const proposals = {
    respond: jest.fn((_: string, id: string) =>
      Promise.resolve({
        conversationId: `conv-${id}`,
        messageId: `msg-${id}`,
        proposal: { status: 'DECLINED' },
      }),
    ),
  };
  const gateway = { emitMessageUpdated: jest.fn(), publishSent: jest.fn() };
  const service = new ListingsService(
    prisma as unknown as PrismaService,
    properties as unknown as PropertiesService,
    stories as unknown as StoriesService,
    chat as unknown as ChatService,
    proposals as unknown as ChatProposalsService,
    gateway as unknown as ChatGateway,
  );
  return { prisma, properties, stories, chat, proposals, gateway, service };
}

describe('ListingsService.close (B6)', () => {
  it.each([
    ['SALE', 'SOLD'],
    ['RENT', 'RENTED'],
    ['EXCHANGE', 'EXCHANGED'],
    ['AUCTION', 'SOLD'],
  ] as const)('a deal on %s is %s', (type, reason) => {
    expect(dealReason(type)).toBe(reason);
  });

  it('closes the ad as usual, keeps the reason, counts its live stories', async () => {
    const { prisma, properties, service } = setup('RENT');
    await expect(service.close(biz, 'p1', 'DEAL', NOW)).resolves.toEqual({
      reason: 'RENTED',
      liveStories: 2,
    });
    expect(properties.close).toHaveBeenCalledWith('biz', 'p1');
    expect(prisma.listingClosing.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { propertyId: 'p1' },
        update: { reason: 'RENTED', closedAt: NOW },
      }),
    );
    expect(prisma.story.count).toHaveBeenCalledWith({
      where: {
        identityId: 'biz',
        propertyId: 'p1',
        status: 'ACTIVE',
        expiresAt: { gt: NOW },
      },
    });
  });

  it('another reason is not a deal', async () => {
    const { service } = setup();
    expect((await service.close(biz, 'p1', 'OTHER', NOW)).reason).toBe('OTHER');
  });

  it('declines the waiting viewings with a line in each chat; one failing stops nothing', async () => {
    const { prisma, proposals, chat, gateway, service } = setup();
    prisma.chatProposal.findMany.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
    proposals.respond.mockRejectedValueOnce(new Error('answered already'));

    await service.close(biz, 'p1', 'DEAL', NOW);

    expect(prisma.chatProposal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          viewingPropertyId: 'p1',
          viewingBusinessId: 'biz',
          status: 'PENDING',
        },
      }),
    );
    expect(proposals.respond).toHaveBeenCalledWith('biz', 'b', 'decline');
    expect(gateway.emitMessageUpdated).toHaveBeenCalledTimes(1);
    expect(chat.sendMessage).toHaveBeenCalledTimes(1);
    expect(chat.sendMessage).toHaveBeenCalledWith(biz, 'conv-b', {
      type: 'TEXT',
      content: VIEWING_CLOSED_MESSAGE,
    });
    expect(gateway.publishSent).toHaveBeenCalledTimes(1);
  });

  it('someone else’s ad: 404; one that isn’t live: refused, nothing recorded', async () => {
    const a = setup();
    a.prisma.property.findFirst.mockResolvedValue(null);
    await expect(a.service.close(biz, 'p1', 'DEAL', NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(a.properties.close).not.toHaveBeenCalled();

    const b = setup();
    b.properties.close.mockRejectedValue(new BadRequestException());
    await expect(b.service.close(biz, 'p1', 'DEAL', NOW)).rejects.toThrow(
      BadRequestException,
    );
    expect(b.prisma.listingClosing.upsert).not.toHaveBeenCalled();
  });
});

describe('ListingsService.deleteStories (B6)', () => {
  it('deletes each live story of the ad, as its author', async () => {
    const { stories, service } = setup();
    await expect(service.deleteStories(biz, 'p1', NOW)).resolves.toEqual({
      deleted: 2,
    });
    expect(stories.remove).toHaveBeenCalledWith('s1', 'biz', NOW);
    expect(stories.remove).toHaveBeenCalledWith('s2', 'biz', NOW);
  });

  it('someone else’s ad: 404', async () => {
    const { prisma, stories, service } = setup();
    prisma.property.findFirst.mockResolvedValue(null);
    await expect(service.deleteStories(biz, 'p1', NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(stories.remove).not.toHaveBeenCalled();
  });
});
