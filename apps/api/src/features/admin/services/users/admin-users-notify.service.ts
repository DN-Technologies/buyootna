import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { PushService } from '../../../../core/push/push.service';
import { MailService } from '../../../../core/mail/mail.service';
import { escapeHtml } from '../../../../core/mail/escape-html';
import { adminCustomMessageTemplate } from '../../../../core/mail/templates/admin-custom-message.template';
import { NotificationsService } from '../../../notifications/notifications.service';
import {
  AdminNotifyUsersDto,
  AdminNotifyUsersResponseDto,
} from '../../dto/admin-notify-users.dto';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';

/**
 * The most users one «ارسال اشعار» may reach. The portal selects at most
 * one page of users (10, on the users and verifications pages), so 50 is
 * room to spare, not a target. Each user is a notification, a push, an
 * email and an audit row, one after another inside this one request: a
 * mass send belongs to «رسائل بيوتنا الرسمية», not here.
 */
export const NOTIFY_MAX_RECIPIENTS = 50;

/**
 * «ارسال اشعار»: one message to the chosen users, in the app (its
 * notifications list and a push to their phones) and/or by email.
 */
@Injectable()
export class AdminUsersNotifyService {
  private readonly logger = new Logger(AdminUsersNotifyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly push: PushService,
    private readonly mailService: MailService,
    private readonly auditLog: AdminAuditLogService,
  ) {}

  async notifyUsers(
    dto: AdminNotifyUsersDto,
    adminUserId?: string,
  ): Promise<AdminNotifyUsersResponseDto> {
    // A user listed twice gets it once (the verifications page lists a user
    // once per request)
    const userIds = [...new Set(dto.userIds)];
    if (userIds.length > NOTIFY_MAX_RECIPIENTS) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'NOTIFY_TOO_MANY_RECIPIENTS',
        message: `يمكن إرسال الإشعار إلى ${NOTIFY_MAX_RECIPIENTS} مستخدماً كحد أقصى في المرة الواحدة (المحدد: ${userIds.length}).`,
      });
    }
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const notifiedUserIds: string[] = [];
    const failedUserIds: string[] = [];

    for (const userId of userIds) {
      const user = userMap.get(userId);
      if (!user) {
        failedUserIds.push(userId);
        continue;
      }

      try {
        if (dto.notifyInApp !== false) {
          await this.notificationsService.create({
            userId: user.id,
            type: 'ADMIN_CUSTOM_MESSAGE',
            title: dto.title,
            body: dto.message,
          });
          await this.pushBestEffort(user.id, dto.title, dto.message);
        }

        if (dto.notifyEmail !== false && user.email) {
          // Best-effort: a delivery failure for one recipient shouldn't
          // fail the whole batch -- matches AdminIdentityService's
          // sendMailBestEffort pattern for the same reason.
          try {
            await this.mailService.sendMail({
              to: user.email,
              subject: dto.title,
              html: adminCustomMessageTemplate({
                // The admin's text goes into HTML: escaped, as the ad notices do
                userName: escapeHtml(user.name || 'مستخدم بيوتنا'),
                title: escapeHtml(dto.title),
                message: escapeHtml(dto.message),
              }),
            });
          } catch {
            // Notification still counts as sent (in-app succeeded, or
            // in-app was skipped intentionally); only email delivery failed.
          }
        }

        notifiedUserIds.push(userId);
        await this.auditLog.log({
          actorAdminId: adminUserId,
          action: 'USER_NOTIFIED',
          targetType: 'USER',
          targetId: userId,
          targetUserId: userId,
          metadata: { title: dto.title },
        });
      } catch {
        failedUserIds.push(userId);
      }
    }

    return {
      message: `تم إرسال الإشعار إلى ${notifiedUserIds.length} مستخدم.`,
      notifiedCount: notifiedUserIds.length,
      notifiedUserIds,
      failedUserIds,
    };
  }

  // A push to each phone the user is signed in on, as the ad notices do. Best
  // effort: the notice is already in their list, so a push failure (no
  // phone, Expo down) doesn't fail the send.
  private async pushBestEffort(userId: string, title: string, body: string) {
    try {
      const sessions = await this.prisma.session.findMany({
        where: { userId, pushToken: { not: null } },
        select: { pushToken: true },
      });
      await this.push.sendToTokens(
        sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
        { title, body, data: { type: 'ADMIN_CUSTOM_MESSAGE' } },
      );
    } catch (error) {
      this.logger.warn(`Push to user ${userId} failed: ${error}`);
    }
  }
}
