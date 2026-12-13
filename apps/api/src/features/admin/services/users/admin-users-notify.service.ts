import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { MailService } from '../../../../core/mail/mail.service';
import { adminCustomMessageTemplate } from '../../../../core/mail/templates/admin-custom-message.template';
import { NotificationsService } from '../../../notifications/notifications.service';
import {
  AdminNotifyUsersDto,
  AdminNotifyUsersResponseDto,
} from '../../dto/admin-notify-users.dto';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';

/** «ارسال اشعار»: one message to the chosen users, in the app and/or by email. */
@Injectable()
export class AdminUsersNotifyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
    private readonly auditLog: AdminAuditLogService,
  ) {}

  async notifyUsers(
    dto: AdminNotifyUsersDto,
    adminUserId?: string,
  ): Promise<AdminNotifyUsersResponseDto> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: dto.userIds } },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const notifiedUserIds: string[] = [];
    const failedUserIds: string[] = [];

    for (const userId of dto.userIds) {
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
                userName: user.name || 'مستخدم بيوتنا',
                title: dto.title,
                message: dto.message,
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
}
