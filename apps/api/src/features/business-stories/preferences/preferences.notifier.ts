import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { NotificationsService } from '../../notifications/notifications.service';

/** Sharing again within a day of the last share doesn't notify again. */
export const SHARE_NOTICE_GAP_MS = 24 * 60 * 60 * 1000;

export const shareNotice = (name: string, inBook: boolean) => ({
  title: 'شارك عميل تفضيلاته معك',
  body: inBook
    ? `${name} شارك معك عمليات البحث المحفوظة لديه`
    : `${name} شارك معك عمليات البحث المحفوظة لديه. اطلع عليها وقرر إضافته إلى قائمة العملاء`,
});

/**
 * The client's page when they're in the book, else what they shared, with
 * «إضافة إلى قائمة العملاء» and «تجاهل» (owner, 2026-12-18).
 */
export const shareRoute = (clientId: string | null, customerId: string) =>
  clientId
    ? `/company-client/${clientId}`
    : `/shared-preferences/${customerId}`;

/**
 * Business Stories D1: tells a company or office that a customer shared
 * their saved searches with it (owner, 2026-12-18). Never throws: the
 * share is already saved.
 */
@Injectable()
export class PreferencesNotifier {
  private readonly logger = new Logger(PreferencesNotifier.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  async shared(params: {
    businessIdentityId: string;
    businessUserId: string;
    customerIdentityId: string;
    customerName: string;
    lastSharedAt: Date | null;
    now: Date;
  }): Promise<void> {
    if (
      params.lastSharedAt &&
      params.now.getTime() - params.lastSharedAt.getTime() < SHARE_NOTICE_GAP_MS
    ) {
      return;
    }
    try {
      const entry = await this.prisma.companyClient.findFirst({
        where: {
          companyIdentityId: params.businessIdentityId,
          clientIdentityId: params.customerIdentityId,
        },
        select: { id: true },
      });
      const clientId = entry?.id ?? null;
      const route = shareRoute(clientId, params.customerIdentityId);
      const notice = shareNotice(params.customerName, !!clientId);
      await this.notifications.create({
        userId: params.businessUserId,
        identityId: params.businessIdentityId,
        type: NotificationType.PREFERENCES_SHARED,
        ...notice,
        data: { route, clientId, customerId: params.customerIdentityId },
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
            type: NotificationType.PREFERENCES_SHARED,
            route,
            identityId: params.businessIdentityId,
          },
        },
      );
    } catch (error) {
      this.logger.error(
        `Preferences notice for ${params.businessIdentityId} failed`,
        error as Error,
      );
    }
  }
}
