import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { liveStoryWhere } from '../../stories/stories.mapper';
import { BUSINESS_STORIES_FLAG } from '../business-stories.flag';
import { interestRoute } from '../engagement/interest.notifier';

/** A story lives 24 hours: one notice per listing in that time is enough. */
const NOTICE_WINDOW_MS = 24 * 60 * 60 * 1000;

export const EXPIRED_NOTICE = {
  title: 'انتهى إعلان له قصة نشطة',
  body: 'انتهت مدة إعلانك وما زالت قصته نشطة. أعد نشر الإعلان أو احذف القصة.',
};

/**
 * Business Stories B6: once an hour, a business whose ad expired while a
 * story of it is live is told, once per listing. A closed ad needs no
 * notice: closing it already asked about its stories.
 */
@Injectable()
export class ExpiredListingsService {
  private readonly logger = new Logger(ExpiredListingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async remind(now = new Date()): Promise<number> {
    const stories = await this.prisma.story.findMany({
      where: { ...liveStoryWhere(now), property: { status: 'EXPIRED' } },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        identityId: true,
        propertyId: true,
        identity: { select: { userId: true } },
        property: { select: { identityId: true } },
      },
    });
    const seen = new Set<string>();
    let sent = 0;
    for (const story of stories) {
      const { propertyId } = story;
      if (!propertyId || seen.has(propertyId)) continue;
      if (story.property?.identityId !== story.identityId) continue;
      seen.add(propertyId);
      try {
        if (await this.tell({ ...story, propertyId }, now)) sent += 1;
      } catch (error) {
        this.logger.error(
          `Expired listing notice for ${propertyId} failed`,
          error as Error,
        );
      }
    }
    return sent;
  }

  private async tell(
    story: {
      id: string;
      identityId: string;
      propertyId: string;
      identity: { userId: string };
    },
    now: Date,
  ): Promise<boolean> {
    const { userId } = story.identity;
    if (!(await this.flags.isEnabled(BUSINESS_STORIES_FLAG, userId))) {
      return false;
    }
    const type = NotificationType.STORY_LISTING_CLOSED;
    const told = await this.prisma.notification.findFirst({
      where: {
        userId,
        type,
        createdAt: { gt: new Date(now.getTime() - NOTICE_WINDOW_MS) },
        data: { path: ['propertyId'], equals: story.propertyId },
      },
      select: { id: true },
    });
    if (told) return false;

    const route = interestRoute(story.identityId, story.id);
    await this.notifications.create({
      userId,
      identityId: story.identityId,
      type,
      ...EXPIRED_NOTICE,
      data: { route, storyId: story.id, propertyId: story.propertyId },
    });
    const sessions = await this.prisma.session.findMany({
      where: { userId, pushToken: { not: null } },
      select: { pushToken: true },
    });
    await this.push.sendToTokens(
      sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
      {
        ...EXPIRED_NOTICE,
        // Opened as that company/office (openAsPersona)
        data: { type, route, identityId: story.identityId },
      },
    );
    return true;
  }
}
