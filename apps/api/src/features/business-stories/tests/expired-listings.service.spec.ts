import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import { ExpiredListingsService } from '../listings/expired-listings.service';

const NOW = new Date('2026-12-17T10:00:00.000Z');
const story = (id: string, propertyId: string, owner = 'biz') => ({
  id,
  identityId: 'biz',
  propertyId,
  identity: { userId: 'biz-user' },
  property: { identityId: owner },
});

function setup(enabled = true) {
  const prisma = {
    story: {
      findMany: jest.fn().mockResolvedValue([story('s1', 'p1')]),
    },
    notification: { findFirst: jest.fn().mockResolvedValue(null) },
    session: { findMany: jest.fn().mockResolvedValue([{ pushToken: 't' }]) },
  };
  const create = jest.fn();
  const sendToTokens = jest.fn();
  const service = new ExpiredListingsService(
    prisma as unknown as PrismaService,
    {
      isEnabled: jest.fn().mockResolvedValue(enabled),
    } as unknown as FeatureFlagsService,
    { create } as unknown as NotificationsService,
    { sendToTokens } as unknown as PushService,
  );
  return { prisma, create, sendToTokens, service };
}

describe('ExpiredListingsService (B6)', () => {
  it('tells the business once per listing, however many stories', async () => {
    const { prisma, create, sendToTokens, service } = setup();
    prisma.story.findMany.mockResolvedValue([
      story('s1', 'p1'),
      story('s2', 'p1'),
      story('s3', 'p2'),
    ]);
    await expect(service.remind(NOW)).resolves.toBe(2);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'biz-user',
        identityId: 'biz',
        type: 'STORY_LISTING_CLOSED',
        data: {
          route: '/stories/biz?source=archive&storyId=s1',
          storyId: 's1',
          propertyId: 'p1',
        },
      }),
    );
    expect(sendToTokens).toHaveBeenCalledTimes(2);
  });

  it('not again the next hour', async () => {
    const { prisma, create, service } = setup();
    prisma.notification.findFirst.mockResolvedValue({ id: 'n1' });
    await expect(service.remind(NOW)).resolves.toBe(0);
    expect(create).not.toHaveBeenCalled();
  });

  it('flag off for the business, or the listing is no longer its own: nothing', async () => {
    const off = setup(false);
    await off.service.remind(NOW);
    expect(off.create).not.toHaveBeenCalled();

    const moved = setup();
    moved.prisma.story.findMany.mockResolvedValue([
      story('s1', 'p1', 'someone-else'),
    ]);
    await moved.service.remind(NOW);
    expect(moved.create).not.toHaveBeenCalled();
  });
});
