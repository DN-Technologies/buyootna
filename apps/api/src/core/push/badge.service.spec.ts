import { FeatureFlagsService } from '../../features/feature-flags/feature-flags.service';
import { PrismaService } from '../prisma/prisma.service';
import { BadgeService } from './badge.service';

describe('BadgeService', () => {
  const prisma = {
    $queryRaw: jest.fn(),
    notification: { count: jest.fn() },
  };
  const flags = { isEnabled: jest.fn() };
  const service = new BadgeService(
    prisma as unknown as PrismaService,
    flags as unknown as FeatureFlagsService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    flags.isEnabled.mockResolvedValue(false);
  });

  it.each([true, false])(
    'leaves archived chats out only while the flag is on for the account (%s)',
    async (on) => {
      flags.isEnabled.mockResolvedValue(on);
      prisma.$queryRaw.mockResolvedValue([{ count: 1n }]);
      prisma.notification.count.mockResolvedValue(0);
      await service.countFor('u1', 'i1');
      expect(flags.isEnabled).toHaveBeenCalledWith('chat-archive', 'u1');
      const [sql, ...values] = prisma.$queryRaw.mock.calls[0] as [
        string[],
        ...unknown[],
      ];
      expect(sql.join('?')).toContain('OR p."archivedAt" IS NULL');
      expect(values).toContain(on);
    },
  );

  it("adds the persona's unread chat messages to the account's unread notifications", async () => {
    prisma.$queryRaw.mockResolvedValue([{ count: 5n }]);
    prisma.notification.count.mockResolvedValue(2);

    expect(await service.countFor('u1', 'i1')).toEqual({
      count: 7,
      chats: 5,
      notifications: 2,
    });
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: 'u1', isRead: false },
    });
    // Only messages from others, after the last read, not deleted on this side
    const sql = (prisma.$queryRaw.mock.calls[0][0] as string[]).join('?');
    expect(sql).toContain('"senderIdentityId" IS DISTINCT FROM');
    expect(sql).toContain('"lastReadAt"');
    expect(sql).toContain('"MessageHidden"');
  });

  it('counts only notifications when the device has no active persona', async () => {
    prisma.notification.count.mockResolvedValue(3);
    expect(await service.countFor('u1', null)).toEqual({
      count: 3,
      chats: 0,
      notifications: 3,
    });
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
