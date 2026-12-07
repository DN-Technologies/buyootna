import { Injectable, Logger } from '@nestjs/common';
import { IdentityType, NotificationType } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { NotificationsService } from '../../notifications/notifications.service';

/** «شركتك» or «مكتبك», as the notices say it. */
export const ownWord = (type: IdentityType) =>
  type === IdentityType.OFFICE ? 'مكتبك' : 'شركتك';

// Figma 10541:181178: the admin sent fields back
export const changesRequestedNotice = (
  type: IdentityType,
  reason?: string | null,
) => ({
  title: `طلب مراجعة بيانات توثيق ${ownWord(type)}`,
  body: `بعد مراجعة طلبك من ادارة بيوتنا، تحتاج إلى تحديث بعض البيانات لاستكمال عملية التوثيق.${reason?.trim() ? `\n${reason.trim()}` : ''}`,
});

export const approvedNotice = {
  title: 'حسابك موثق بنجاح',
  body: 'تم التحقق من بيانات الرخصة واعتماد حسابك.',
};

export type VerificationEvent =
  'approved' | 'changes-requested' | 'license-expiring';

/**
 * The app screen a «طلب التوثيق» notice opens (mobile's
 * features/individual/utils/notificationRoute.ts maps old notices the same
 * way): the More tab once verified, «استكمال بيانات طلب التوثيق» when sent
 * back, the renewal form when the licence is expiring.
 */
export function verificationRoute(
  type: IdentityType,
  event: VerificationEvent,
): string {
  const office = type === IdentityType.OFFICE;
  switch (event) {
    case 'approved':
      return office ? '/office-more' : '/company-more';
    case 'changes-requested':
      return office
        ? '/(office)/(more)/office-verification'
        : '/company-verification';
    case 'license-expiring':
      return office
        ? '/(office)/(more)/office-verification-submit?mode=renew'
        : '/company-verification-submit?mode=renew';
  }
}

/**
 * Tells a company/office about its «طلب التوثيق»: the in-app notification
 * plus a push to the owner's devices, both carrying the screen to open.
 * Never throws: the admin's decision (or the reminder) already happened.
 */
@Injectable()
export class VerificationNotifierService {
  private readonly logger = new Logger(VerificationNotifierService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  async notify(params: {
    userId: string;
    identityId: string;
    identityType: IdentityType;
    type: NotificationType;
    event: VerificationEvent;
    title: string;
    body: string;
  }): Promise<void> {
    const route = verificationRoute(params.identityType, params.event);
    try {
      await this.notifications.create({
        userId: params.userId,
        identityId: params.identityId,
        type: params.type,
        title: params.title,
        body: params.body,
        data: { route },
      });
      const sessions = await this.prisma.session.findMany({
        where: { userId: params.userId, pushToken: { not: null } },
        select: { pushToken: true },
      });
      await this.push.sendToTokens(
        sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
        {
          title: params.title,
          body: params.body,
          // Opened as that company/office (openAsPersona)
          data: { type: params.type, route, identityId: params.identityId },
        },
      );
    } catch (error) {
      this.logger.error(
        `Verification notice for ${params.identityId} failed`,
        error as Error,
      );
    }
  }
}
