import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { IdentityType, ListingStatus } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import { PushService } from '../../core/push/push.service';
import { NotificationsService } from '../notifications/notifications.service';

const DAY_MS = 24 * 60 * 60 * 1000;
// Days before an ad ends at which its office hears of it (as the pulse)
const REMINDER_DAYS = 3;
const ROUTE = '/(office)/office-properties';

export const adExpiryNotice = (count: number) =>
  count === 1
    ? {
        title: 'إعلانك يقترب من الانتهاء',
        body: 'ينتهي أحد إعلاناتك خلال 3 أيام. يمكنك إعادة نشره من المؤرشفة بعد انتهائه.',
      }
    : {
        title: 'إعلاناتك تقترب من الانتهاء',
        body: `عدد الإعلانات التي تنتهي خلال 3 أيام: ${count}. يمكنك إعادة نشرها من المؤرشفة بعد انتهائها.`,
      };

/**
 * «اقتراب انتهاء الإعلان»: once a day, each office with live ads ending in
 * three days gets one notice for them all. The daily run looks at one day's
 * ads only, so an ad is announced once, as the company subscriptions do.
 */
@Injectable()
export class OfficeAdExpiryService {
  private readonly logger = new Logger(OfficeAdExpiryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async remindExpiring(now = new Date()): Promise<number> {
    const to = new Date(now.getTime() + REMINDER_DAYS * DAY_MS);
    const from = new Date(to.getTime() - DAY_MS);
    const ads = await this.prisma.property.findMany({
      where: {
        status: ListingStatus.ACTIVE,
        endDate: { gt: from, lte: to },
        identity: {
          type: IdentityType.OFFICE,
          officeData: { is: { adsNotifyExpiry: true } },
          user: { isDisabled: false, isBlocked: false },
        },
      },
      select: { identityId: true, identity: { select: { userId: true } } },
    });

    const offices = new Map<string, { userId: string; count: number }>();
    for (const ad of ads) {
      if (!ad.identityId || !ad.identity) continue;
      const office = offices.get(ad.identityId);
      if (office) office.count += 1;
      else offices.set(ad.identityId, { userId: ad.identity.userId, count: 1 });
    }

    for (const [identityId, { userId, count }] of offices) {
      // One office's failure never stops the rest
      try {
        await this.remind(identityId, userId, count);
      } catch (error) {
        this.logger.error(`Ad expiry notice for ${identityId} failed`, error);
      }
    }
    if (offices.size > 0) {
      this.logger.log(`Told ${offices.size} office(s) of ads about to end`);
    }
    return offices.size;
  }

  private async remind(identityId: string, userId: string, count: number) {
    const notice = adExpiryNotice(count);
    await this.notifications.create({
      userId,
      identityId,
      type: 'AD_EXPIRING',
      ...notice,
      data: { route: ROUTE },
    });
    const sessions = await this.prisma.session.findMany({
      where: {
        userId,
        isActive: true,
        pushToken: { not: null },
        user: {
          OR: [
            { notifPreferences: { is: null } },
            { notifPreferences: { is: { appEnabled: true } } },
          ],
        },
      },
      select: { pushToken: true },
    });
    const tokens = sessions
      .map((s) => s.pushToken)
      .filter((t): t is string => !!t);
    if (tokens.length === 0) return;
    await this.push.sendToTokens(tokens, {
      ...notice,
      // Opened as that office (openAsPersona)
      data: { type: 'AD_EXPIRING', route: ROUTE, identityId },
    });
  }
}
