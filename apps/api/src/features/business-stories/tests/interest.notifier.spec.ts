import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import {
  INTEREST_GROUP_MS,
  InterestNotifier,
  interestNotice,
} from '../engagement/interest.notifier';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const params = {
  businessIdentityId: 'biz',
  businessUserId: 'biz-user',
  storyId: 'story-1',
  actorName: 'سارة',
  now: NOW,
};

function setup() {
  const prisma = {
    notification: {
      findFirst: jest.fn().mockResolvedValue(null),
      update: jest.fn(),
    },
    session: {
      findMany: jest
        .fn()
        .mockResolvedValue([{ pushToken: 'ExponentPushToken[a]' }]),
    },
  };
  const notifications = { create: jest.fn() };
  const push = { sendToTokens: jest.fn() };
  const notifier = new InterestNotifier(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  return { prisma, notifications, push, notifier };
}

describe('InterestNotifier (C1)', () => {
  it('texts', () => {
    expect(interestNotice(1, 'سارة')).toEqual({
      title: 'مهتم بقصتك',
      body: 'سارة مهتم بقصتك',
    });
    expect(interestNotice(4, 'x')).toEqual({
      title: 'مهتمون بقصصك',
      body: '4 مهتمين جدد بقصصك',
    });
  });

  it('a first «مهتم»: a notice and a push, opening the story', async () => {
    const { prisma, notifications, push, notifier } = setup();
    await notifier.interested(params);
    expect(prisma.notification.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'biz-user',
          identityId: 'biz',
          type: 'STORY_INTEREST',
          isRead: false,
          createdAt: { gt: new Date(NOW.getTime() - INTEREST_GROUP_MS) },
        },
      }),
    );
    const route = '/stories/biz?source=archive&storyId=story-1';
    expect(notifications.create).toHaveBeenCalledWith({
      userId: 'biz-user',
      identityId: 'biz',
      type: 'STORY_INTEREST',
      title: 'مهتم بقصتك',
      body: 'سارة مهتم بقصتك',
      data: { route, storyId: 'story-1', count: 1 },
    });
    expect(push.sendToTokens).toHaveBeenCalledWith(['ExponentPushToken[a]'], {
      title: 'مهتم بقصتك',
      body: 'سارة مهتم بقصتك',
      data: { type: 'STORY_INTEREST', route, identityId: 'biz' },
    });
  });

  it('within the hour: the unread notice counts up, no new push', async () => {
    const { prisma, notifications, push, notifier } = setup();
    prisma.notification.findFirst.mockResolvedValue({
      id: 'n-1',
      data: { count: 2 },
    });
    await notifier.interested(params);
    expect(prisma.notification.update).toHaveBeenCalledWith({
      where: { id: 'n-1' },
      data: {
        title: 'مهتمون بقصصك',
        body: '3 مهتمين جدد بقصصك',
        data: {
          route: '/stories/biz?source=archive&storyId=story-1',
          storyId: 'story-1',
          count: 3,
        },
      },
    });
    expect(notifications.create).not.toHaveBeenCalled();
    expect(push.sendToTokens).not.toHaveBeenCalled();
  });

  it('never throws', async () => {
    const { prisma, notifier } = setup();
    prisma.notification.findFirst.mockRejectedValue(new Error('db down'));
    await expect(notifier.interested(params)).resolves.toBeUndefined();
  });
});
