import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { IdentityType } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { renewalWindowEnd } from './license-expiry';
import { LICENSE_RENEWAL_FLAG } from './verification.types';
import {
  ownWord,
  VerificationNotifierService,
} from './verification-notifier.service';

// Figma 10541:181414
export const renewalNotice = (type: IdentityType) => {
  const own = ownWord(type);
  return {
    title: `جدّد رخصة ${own} للحفاظ على التوثيق`,
    body: `اقترب موعد انتهاء رخصة ${own} المسجلة على بيوتنا. يرجى تجديد الرخصة وإرسال النسخة الجديدة قبل تاريخ الانتهاء للحفاظ على شارة التوثيق في ملف ${own}.`,
  };
};

/**
 * «جدّد رخصة شركتك»: once a day, every verified company/office whose
 * licence expires within 30 days, and that hasn't heard yet, is reminded
 * (once per licence: approving a renewal clears licenseRenewalNotifiedAt).
 * Only for accounts the license-renewal flag is on for (OFF until an admin
 * turns it on). What happens when it actually expires is not decided yet:
 * the badge stays.
 */
@Injectable()
export class LicenseRenewalService {
  private readonly logger = new Logger(LicenseRenewalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: VerificationNotifierService,
    private readonly flags: FeatureFlagsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_10AM)
  async remindExpiring(now = new Date()): Promise<number> {
    const where = {
      isVerified: true,
      licenseExpiresAt: { lte: renewalWindowEnd(now) },
      licenseRenewalNotifiedAt: null,
    };
    const select = {
      identityId: true,
      identity: { select: { userId: true } },
    } as const;
    const [companies, offices] = await Promise.all([
      this.prisma.companyIdentityData.findMany({ where, select }),
      this.prisma.officeIdentityData.findMany({ where, select }),
    ]);
    const due = [
      ...companies.map((c) => ({ ...c, type: IdentityType.COMPANY })),
      ...offices.map((o) => ({ ...o, type: IdentityType.OFFICE })),
    ];

    let sent = 0;
    for (const provider of due) {
      // Not marked either: it is reminded once the flag is on for it
      const enabled = await this.flags.isEnabled(
        LICENSE_RENEWAL_FLAG,
        provider.identity.userId,
      );
      if (!enabled) continue;

      // A renewal already sent: no reminder
      const open = await this.prisma.companyVerificationRequest.findFirst({
        where: {
          identityId: provider.identityId,
          status: { in: ['PENDING', 'CHANGES_REQUESTED'] },
        },
        select: { id: true },
      });
      if (open) continue;

      // Marked first: a crash after it loses one reminder, never doubles it
      const marked =
        provider.type === IdentityType.OFFICE
          ? await this.prisma.officeIdentityData.updateMany({
              where: { identityId: provider.identityId, ...where },
              data: { licenseRenewalNotifiedAt: now },
            })
          : await this.prisma.companyIdentityData.updateMany({
              where: { identityId: provider.identityId, ...where },
              data: { licenseRenewalNotifiedAt: now },
            });
      if (marked.count === 0) continue;

      await this.notifier.notify({
        userId: provider.identity.userId,
        identityId: provider.identityId,
        identityType: provider.type,
        type: 'IDENTITY_LICENSE_EXPIRING',
        event: 'license-expiring',
        ...renewalNotice(provider.type),
      });
      sent += 1;
    }
    if (sent > 0) this.logger.log(`Sent ${sent} licence renewal reminder(s)`);
    return sent;
  }
}
