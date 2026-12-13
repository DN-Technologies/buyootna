import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { PushService } from '../../../../core/push/push.service';
import { MailService } from '../../../../core/mail/mail.service';
import { adminCustomMessageTemplate } from '../../../../core/mail/templates/admin-custom-message.template';
import { NotificationsService } from '../../../notifications/notifications.service';

export type AdNoticeAction = 'HIDDEN' | 'REPUBLISHED' | 'DELETED';

export interface AdNoticeChannels {
  notifyEmail?: boolean;
  notifyApp?: boolean;
}

const TITLES: Record<AdNoticeAction, string> = {
  HIDDEN: 'تم إخفاء إعلانك',
  REPUBLISHED: 'تمت إعادة نشر إعلانك',
  DELETED: 'تم حذف إعلانك',
};

function bodyFor(action: AdNoticeAction, ref: string): string {
  switch (action) {
    case 'HIDDEN':
      return `أخفت إدارة بيوتنا إعلانك رقم ${ref}، فلم يعد ظاهراً للمستخدمين.`;
    case 'REPUBLISHED':
      return `أعادت إدارة بيوتنا نشر إعلانك رقم ${ref}، وهو ظاهر الآن للمستخدمين.`;
    case 'DELETED':
      return `حذفت إدارة بيوتنا إعلانك رقم ${ref} من المنصة.`;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * «ارسال اشعار للمستخدم عبر» on the admin's hide / republish / delete ad
 * dialogs (D33): tells the ad's owner, only on the channels the admin
 * ticked, with the reason when one was given. In-app goes to the persona
 * that owns the ad, with a push to the account's phones. Never throws: the
 * action on the ad has already happened.
 */
@Injectable()
export class AdminAdNoticeService {
  private readonly logger = new Logger(AdminAdNoticeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly push: PushService,
    private readonly mailService: MailService,
  ) {}

  async notifyOwner(params: {
    action: AdNoticeAction;
    ownerUserId: string | null | undefined;
    identityId?: string | null;
    referenceNumber: number;
    reason?: string;
    channels: AdNoticeChannels;
  }): Promise<void> {
    const { action, ownerUserId, identityId, referenceNumber, channels } =
      params;
    if (!ownerUserId || (!channels.notifyApp && !channels.notifyEmail)) return;

    const reason = params.reason?.trim();
    const title = TITLES[action];
    const body = bodyFor(action, `#${referenceNumber}`);
    const fullBody = reason ? `${body} السبب: ${reason}` : body;

    if (channels.notifyApp) {
      try {
        await this.notificationsService.create({
          userId: ownerUserId,
          identityId: identityId ?? undefined,
          type: 'ADMIN_CUSTOM_MESSAGE',
          title,
          body: fullBody,
        });
        const sessions = await this.prisma.session.findMany({
          where: { userId: ownerUserId, pushToken: { not: null } },
          select: { pushToken: true },
        });
        await this.push.sendToTokens(
          sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
          {
            title,
            body: fullBody,
            data: {
              type: 'ADMIN_CUSTOM_MESSAGE',
              ...(identityId ? { identityId } : {}),
            },
          },
        );
      } catch (error) {
        this.logger.warn(`Failed to notify user ${ownerUserId}: ${error}`);
      }
    }

    if (channels.notifyEmail) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { id: ownerUserId },
          select: { email: true, name: true },
        });
        if (!user?.email) return;
        const message = reason
          ? `${escapeHtml(body)}<br>السبب: ${escapeHtml(reason)}`
          : escapeHtml(body);
        await this.mailService.sendMail({
          to: user.email,
          subject: title,
          html: adminCustomMessageTemplate({
            userName: escapeHtml(user.name || 'مستخدم بيوتنا'),
            title,
            message,
          }),
        });
      } catch (error) {
        this.logger.warn(`Failed to email user ${ownerUserId}: ${error}`);
      }
    }
  }
}
