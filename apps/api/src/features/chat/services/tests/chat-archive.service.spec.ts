import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../../feature-flags/feature-flags.service';
import { ChatArchiveService } from '../chat-archive.service';

describe('ChatArchiveService', () => {
  const participant = {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  };
  const flags = { isEnabled: jest.fn() };
  const service = new ChatArchiveService(
    { conversationParticipant: participant } as unknown as PrismaService,
    flags as unknown as FeatureFlagsService,
  );
  const mine = (over: object = {}) =>
    participant.findFirst.mockResolvedValue({
      id: 'p1',
      archivedAt: null,
      conversation: { propertyId: 'ad1', requestId: null },
      ...over,
    });

  beforeEach(() => {
    jest.clearAllMocks();
    flags.isEnabled.mockResolvedValue(true);
    mine();
  });

  it("archives this persona's side only, the whole chat by default", async () => {
    await service.archive('u1', 'i1', 'c1');
    expect(participant.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conversationId: 'c1', identityId: 'i1' },
      }),
    );
    expect(participant.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { archivedAt: expect.any(Date) as Date, archivedTopic: null },
    });
  });

  it('keeps the first date when repeated, and takes the new choice', async () => {
    const archivedAt = new Date(0);
    mine({ archivedAt });
    await service.archive('u1', 'i1', 'c1', true);
    expect(participant.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { archivedAt, archivedTopic: 'property:ad1' },
    });
  });

  it('for this ad only: a request takes the ad place; neither is refused', async () => {
    mine({ conversation: { propertyId: null, requestId: 'r1' } });
    await service.archive('u1', 'i1', 'c1', true);
    expect(participant.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          archivedAt: expect.any(Date) as Date,
          archivedTopic: 'request:r1',
        },
      }),
    );
    mine({ conversation: { propertyId: null, requestId: null } });
    await expect(service.archive('u1', 'i1', 'c1', true)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('refuses someone outside the chat', async () => {
    participant.findFirst.mockResolvedValue(null);
    await expect(service.archive('u1', 'i1', 'c1')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.unarchive('i1', 'c1')).rejects.toThrow(
      ForbiddenException,
    );
    expect(participant.update).not.toHaveBeenCalled();
  });

  it('with the flag off: no archiving, but unarchiving still works', async () => {
    flags.isEnabled.mockResolvedValue(false);
    await expect(service.archive('u1', 'i1', 'c1')).rejects.toThrow(
      NotFoundException,
    );
    expect(participant.update).not.toHaveBeenCalled();

    mine({ archivedTopic: 'property:ad1' });
    expect(await service.unarchive('i1', 'c1')).toBe(true);
    expect(participant.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { archivedAt: null, archivedTopic: null },
    });
  });

  describe('a message in a chat archived for one ad only', () => {
    const archivedFor = (
      archivedTopic: string,
      conversation: { propertyId: string | null; requestId: string | null },
    ) =>
      participant.findMany.mockResolvedValue([
        { id: 'p1', identityId: 'office', archivedTopic, conversation },
      ]);

    it('about the same ad: stays archived', async () => {
      archivedFor('property:ad1', { propertyId: 'ad1', requestId: null });
      expect(await service.bringBack('c1', 'client')).toEqual([]);
      expect(await service.bringBack('c1', 'client', 'ad1')).toEqual([]);
      expect(participant.updateMany).not.toHaveBeenCalled();
    });

    it.each([
      ['another ad', { propertyId: 'ad2', requestId: null }, null],
      ['a request', { propertyId: null, requestId: 'r1' }, null],
      ['no ad (from the profile)', { propertyId: null, requestId: null }, null],
      ['a shared ad', { propertyId: 'ad1', requestId: null }, 'ad2'],
    ])('about %s: comes back', async (_, conversation, shared) => {
      archivedFor('property:ad1', conversation);
      expect(await service.bringBack('c1', 'client', shared)).toEqual([
        'office',
      ]);
      expect(participant.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['p1'] } },
        data: { archivedAt: null, archivedTopic: null },
      });
    });

    it("never the writer's own, nor a chat archived whole", async () => {
      participant.findMany.mockResolvedValue([]);
      await service.bringBack('c1', 'client');
      expect(participant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            conversationId: 'c1',
            identityId: { not: 'client' },
            archivedAt: { not: null },
            archivedTopic: { not: null },
          },
        }),
      );
    });
  });
});
