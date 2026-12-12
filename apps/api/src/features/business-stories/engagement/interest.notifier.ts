import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { NotificationsService } from '../../notifications/notifications.service';

/** One unread «مهتم» notice per business per hour; its count goes up. */
export const INTEREST_GROUP_MS = 60 * 60 * 1000;

export const interestNotice = (count: number, name: string) =>
  count <= 1
    ? { title: 'مهتم بقصتك', body: `${name} مهتم بقصتك` }
    : { title: 'مهتمون بقصصك', body: `${count} مهتمين جدد بقصصك` };

/** The author's story in its archive (live or past), «المهتمون» from there. */
export const interestRoute = (businessIdentityId: string, storyId: string) =>
  `/stories/${businessIdentityId}?source=archive&storyId=${storyId}`;

/**
 * Business Stories C1: tells a company or office that people tapped «مهتم».
 * Grouped so it never floods: while its last unread notice is under an
 * hour old, that notice's count goes up (no new push); otherwise a new
 * notice and a push. Never throws: the interest is already recorded.
 */
@Injectable()
export class InterestNotifier {
  private readonly logger = new Logger(InterestNotifier.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  async interested(params: {
    businessIdentityId: string;
    businessUserId: string;
    storyId: string;
    actorName: string;
    now?: Date;
  }): Promise<void> {
    const now = params.now ?? new Date();
    const route = interestRoute(params.businessIdentityId, params.storyId);
    try {
      const open = await this.prisma.notification.findFirst({
        where: {
          userId: params.businessUserId,
          identityId: params.businessIdentityId,
          type: NotificationType.STORY_INTEREST,
          isRead: false,
          createdAt: { gt: new Date(now.getTime() - INTEREST_GROUP_MS) },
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
            ...interestNotice(count, params.actorName),
            data: { route, storyId: params.storyId, count },
          },
        });
        return;
      }
      const notice = interestNotice(1, params.actorName);
      await this.notifications.create({
        userId: params.businessUserId,
        identityId: params.businessIdentityId,
        type: NotificationType.STORY_INTEREST,
        ...notice,
        data: { route, storyId: params.storyId, count: 1 },
      });
      const sessions = await this.prisma.session.findMany({
        where: { userId: params.businessUserId, pushToken: { not: null } },
        select: { pushToken: true },
      });
      await this.push.sendToTokens(
        sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
        {
          ...notice,
          // Opened as that company/office (openAsPersona)
          data: {
            type: NotificationType.STORY_INTEREST,
            route,
            identityId: params.businessIdentityId,
          },
        },
      );
    } catch (error) {
      this.logger.error(
        `Interest notice for ${params.businessIdentityId} failed`,
        error as Error,
      );
    }
  }
}
