import { Injectable, Logger } from '@nestjs/common';
import type { NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { NotificationsService } from '../../notifications/notifications.service';

export type ProviderDecision = 'approved' | 'changes-requested' | 'rejected';

// Arabic as stored; English comes from src/i18n/{ar,en}/push.json (the push
// per device language, the in-app list per request). No reason in them: it
// is shown in the app, not on a lock screen.
export const PROVIDER_NOTICES: Record<
  ProviderDecision,
  { type: NotificationType; title: string; body: string }
> = {
  approved: {
    type: 'IDENTITY_APPROVED',
    title: 'تم تفعيل حسابك كمقدم خدمة',
    body: 'تحققت بيوتنا من هويتك واعتمدت ملفك، وأصبح ملفك موثّقاً.',
  },
  'changes-requested': {
    type: 'IDENTITY_EDIT_REQUESTED',
    title: 'طلبك كمقدم خدمة يحتاج إلى تعديل',
    body: 'راجع فريق بيوتنا طلبك، ويحتاج إلى بعض التعديلات قبل تفعيل حسابك. افتح التطبيق لمعرفة المطلوب.',
  },
  rejected: {
    type: 'IDENTITY_REJECTED',
    title: 'لم تتم الموافقة على طلبك كمقدم خدمة',
    body: 'راجع فريق بيوتنا طلبك ولم تتم الموافقة عليه. افتح التطبيق لمعرفة السبب.',
  },
};

// The provider's home shows the decision (and what to fix)
export const PROVIDER_HOME_ROUTE = '/(provider)/provider-home';

/**
 * Tells a provider about the admin's decision: the in-app notice and a push
 * to the account's devices, opened as that provider (openAsPersona). Never
 * throws: the decision has already been saved.
 */
@Injectable()
export class ProviderNotifierService {
  private readonly logger = new Logger(ProviderNotifierService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  async notify(
    userId: string,
    identityId: string,
    decision: ProviderDecision,
  ): Promise<void> {
    const { type, title, body } = PROVIDER_NOTICES[decision];
    const route = PROVIDER_HOME_ROUTE;
    try {
      await this.notifications.create({
        userId,
        identityId,
        type,
        title,
        body,
        data: { route, decision },
      });
      const sessions = await this.prisma.session.findMany({
        where: { userId, pushToken: { not: null } },
        select: { pushToken: true },
      });
      await this.push.sendToTokens(
        sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
        { title, body, data: { type, route, identityId } },
      );
    } catch (error) {
      this.logger.error(
        `Provider decision notice for ${identityId} failed`,
        error as Error,
      );
    }
  }
}
