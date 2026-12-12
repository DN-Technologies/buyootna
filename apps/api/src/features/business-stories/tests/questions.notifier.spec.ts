import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import {
  QUESTION_GROUP_MS,
  QuestionsNotifier,
  questionNotice,
} from '../questions/questions.notifier';

const NOW = new Date('2026-12-08T12:00:00.000Z');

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
  const notifier = new QuestionsNotifier(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  return { prisma, notifications, push, notifier };
}

const asked = {
  businessIdentityId: 'biz',
  businessUserId: 'biz-user',
  now: NOW,
};

describe('QuestionsNotifier (C3)', () => {
  it('texts', () => {
    expect(questionNotice(1)).toEqual({
      title: 'سؤال جديد',
      body: 'وصلك سؤال على قصتك',
    });
    expect(questionNotice(3).body).toBe('3 أسئلة جديدة على قصصك');
  });

  it('a first question: a notice and a push, opening the inbox as the business', async () => {
    const { prisma, notifications, push, notifier } = setup();
    await notifier.asked(asked);
    expect(prisma.notification.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'biz-user',
          identityId: 'biz',
          type: 'STORY_QUESTION',
          isRead: false,
          createdAt: { gt: new Date(NOW.getTime() - QUESTION_GROUP_MS) },
        },
      }),
    );
    expect(notifications.create).toHaveBeenCalledWith({
      userId: 'biz-user',
      identityId: 'biz',
      type: 'STORY_QUESTION',
      title: 'سؤال جديد',
      body: 'وصلك سؤال على قصتك',
      data: { route: '/questions', count: 1 },
    });
    expect(push.sendToTokens).toHaveBeenCalledWith(['ExponentPushToken[a]'], {
      title: 'سؤال جديد',
      body: 'وصلك سؤال على قصتك',
      data: { type: 'STORY_QUESTION', route: '/questions', identityId: 'biz' },
    });
  });

  it('within the hour: the unread notice counts up, no new push', async () => {
    const { prisma, notifications, push, notifier } = setup();
    prisma.notification.findFirst.mockResolvedValue({
      id: 'n1',
      data: { count: 2 },
    });
    await notifier.asked(asked);
    expect(prisma.notification.update).toHaveBeenCalledWith({
      where: { id: 'n1' },
      data: {
        title: 'أسئلة جديدة',
        body: '3 أسئلة جديدة على قصصك',
        data: { route: '/questions', count: 3 },
      },
    });
    expect(notifications.create).not.toHaveBeenCalled();
    expect(push.sendToTokens).not.toHaveBeenCalled();
  });

  it('a public answer tells the asker, opening the story', async () => {
    const { notifications, push, notifier } = setup();
    await notifier.answeredPublicly({
      askerIdentityId: 'cust',
      askerUserId: 'cust-user',
      businessIdentityId: 'biz',
      businessName: 'مكتب النخبة',
      storyId: 'story-1',
    });
    const route = '/stories/biz?source=author&storyId=story-1';
    expect(notifications.create).toHaveBeenCalledWith({
      userId: 'cust-user',
      identityId: 'cust',
      type: 'STORY_QUESTION_ANSWERED',
      title: 'تمت الإجابة على سؤالك',
      body: 'أجاب مكتب النخبة على سؤالك في قصته',
      data: { route, storyId: 'story-1' },
    });
    expect(push.sendToTokens).toHaveBeenCalledWith(
      ['ExponentPushToken[a]'],
      expect.objectContaining({
        data: { type: 'STORY_QUESTION_ANSWERED', route, identityId: 'cust' },
      }),
    );
  });

  it('never throws: the question is already saved', async () => {
    const { prisma, notifier } = setup();
    prisma.notification.findFirst.mockRejectedValue(new Error('db down'));
    await expect(notifier.asked(asked)).resolves.toBeUndefined();
  });
});
