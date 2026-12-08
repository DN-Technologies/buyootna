import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { NotificationsService } from '../../notifications/notifications.service';

/** One unread «سؤال جديد» notice per business per hour; its count goes up. */
export const QUESTION_GROUP_MS = 60 * 60 * 1000;

/** The business's questions inbox (company and office «المزيد»). */
export const QUESTIONS_ROUTE = '/questions';

export const questionNotice = (count: number) =>
  count <= 1
    ? { title: 'سؤال جديد', body: 'وصلك سؤال على قصتك' }
    : { title: 'أسئلة جديدة', body: `${count} أسئلة جديدة على قصصك` };

export const ANSWERED_NOTICE = {
  title: 'تمت الإجابة على سؤالك',
  body: (business: string) => `أجاب ${business} على سؤالك في قصته`,
};

/** The story, opened from the author's profile. */
export const answeredRoute = (businessIdentityId: string, storyId: string) =>
  `/stories/${businessIdentityId}?source=author&storyId=${storyId}`;

/**
 * Business Stories C3: tells a company or office about new questions
 * (grouped like «مهتم»: while its last unread notice is under an hour old
 * the count goes up, no new push), and an asker that its question was
 * answered publicly (a private answer is a chat message, with its own
 * push). Never throws: the question or answer is already saved.
 */
@Injectable()
export class QuestionsNotifier {
  private readonly logger = new Logger(QuestionsNotifier.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  async asked(params: {
    businessIdentityId: string;
    businessUserId: string;
    now?: Date;
  }): Promise<void> {
    const now = params.now ?? new Date();
    try {
      const open = await this.prisma.notification.findFirst({
        where: {
          userId: params.businessUserId,
          identityId: params.businessIdentityId,
          type: NotificationType.STORY_QUESTION,
          isRead: false,
          createdAt: { gt: new Date(now.getTime() - QUESTION_GROUP_MS) },
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, data: true },
      });
      if (open) {
        const data = (open.data ?? {}) as { count?: number };
        const count = (data.count ?? 1) + 1;
        await this.prisma.notification.update({
          where: { id: open.id },
          data: {
            ...questionNotice(count),
            data: { route: QUESTIONS_ROUTE, count },
          },
        });
        return;
      }
      const notice = questionNotice(1);
      await this.notifications.create({
        userId: params.businessUserId,
        identityId: params.businessIdentityId,
        type: NotificationType.STORY_QUESTION,
        ...notice,
        data: { route: QUESTIONS_ROUTE, count: 1 },
      });
      await this.pushTo(params.businessUserId, {
        ...notice,
        data: {
          type: NotificationType.STORY_QUESTION,
          route: QUESTIONS_ROUTE,
          // Opened as that company/office (openAsPersona)
          identityId: params.businessIdentityId,
        },
      });
    } catch (error) {
      this.logger.error(
        `Question notice for ${params.businessIdentityId} failed`,
        error as Error,
      );
    }
  }

  async answeredPublicly(params: {
    askerIdentityId: string;
    askerUserId: string;
    businessIdentityId: string;
    businessName: string;
    storyId: string;
  }): Promise<void> {
    const route = answeredRoute(params.businessIdentityId, params.storyId);
    const notice = {
      title: ANSWERED_NOTICE.title,
      body: ANSWERED_NOTICE.body(params.businessName),
    };
    try {
      await this.notifications.create({
        userId: params.askerUserId,
        identityId: params.askerIdentityId,
        type: NotificationType.STORY_QUESTION_ANSWERED,
        ...notice,
        data: { route, storyId: params.storyId },
      });
      await this.pushTo(params.askerUserId, {
        ...notice,
        data: {
          type: NotificationType.STORY_QUESTION_ANSWERED,
          route,
          identityId: params.askerIdentityId,
        },
      });
    } catch (error) {
      this.logger.error(
        `Answer notice for ${params.askerIdentityId} failed`,
        error as Error,
      );
    }
  }

  private async pushTo(
    userId: string,
    message: { title: string; body: string; data: Record<string, string> },
  ) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, pushToken: { not: null } },
      select: { pushToken: true },
    });
    await this.push.sendToTokens(
      sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
      message,
    );
  }
}
