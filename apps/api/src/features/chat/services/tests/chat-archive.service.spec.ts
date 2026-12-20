import { ForbiddenException, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../../feature-flags/feature-flags.service';
import { ChatArchiveService } from '../chat-archive.service';

describe('ChatArchiveService', () => {
  const participant = { findFirst: jest.fn(), updateMany: jest.fn() };
  const flags = { isEnabled: jest.fn() };
  const service = new ChatArchiveService(
    { conversationParticipant: participant } as unknown as PrismaService,
    flags as unknown as FeatureFlagsService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    flags.isEnabled.mockResolvedValue(true);
    participant.findFirst.mockResolvedValue({ id: 'p1' });
  });

  it("archives this persona's side only, keeping the first date", async () => {
    await service.archive('u1', 'i1', 'c1');
    expect(participant.findFirst).toHaveBeenCalledWith({
      where: { conversationId: 'c1', identityId: 'i1' },
      select: { id: true },
    });
    expect(participant.updateMany).toHaveBeenCalledWith({
      where: { id: 'p1', archivedAt: null },
      data: { archivedAt: expect.any(Date) as Date },
    });
  });

  it('refuses someone outside the chat', async () => {
    participant.findFirst.mockResolvedValue(null);
    await expect(service.archive('u1', 'i1', 'c1')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.unarchive('i1', 'c1')).rejects.toThrow(
      ForbiddenException,
    );
    expect(participant.updateMany).not.toHaveBeenCalled();
  });

  it('with the flag off: no archiving, but unarchiving still works', async () => {
    flags.isEnabled.mockResolvedValue(false);
    await expect(service.archive('u1', 'i1', 'c1')).rejects.toThrow(
      NotFoundException,
    );
    expect(participant.updateMany).not.toHaveBeenCalled();

    await service.unarchive('i1', 'c1');
    expect(participant.updateMany).toHaveBeenCalledWith({
      where: { id: 'p1', archivedAt: { not: null } },
      data: { archivedAt: null },
    });
  });
});
