import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { IdentityType, SlotStatus } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { PushService } from '../../../../core/push/push.service';
import { MailService } from '../../../../core/mail/mail.service';
import { adminCustomMessageTemplate } from '../../../../core/mail/templates/admin-custom-message.template';
import { usableSlotWhere } from '../../../plans/plan-slots.rules';
import { PlansService } from '../../../plans/plans.service';
import { NotificationsService } from '../../../notifications/notifications.service';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';
import { AdminChangePlanDto } from '../../dto/admin-change-plan.dto';
import { AdminGrantExceptionalFeatureDto } from '../../dto/admin-grant-exceptional-feature.dto';
import { findDefaultPersonaId } from '../../../identities/persona-rules';
import { findOwnedIdentity } from '../users/admin-persona.util';

@Injectable()
export class AdminPlansService {
  private readonly logger = new Logger(AdminPlansService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly plansService: PlansService,
    private readonly notificationsService: NotificationsService,
    private readonly auditLog: AdminAuditLogService,
    private readonly push: PushService,
    private readonly mailService: MailService,
  ) {}

  // One persona's wallet, or all of the account's personas together
  async getWallet(userId: string, identityId?: string) {
    if (!identityId) return this.plansService.getAccountWallet(userId);
    await findOwnedIdentity(this.prisma, userId, identityId);
    return this.plansService.getWallet(identityId);
  }

  // Credits are per persona: the one named, else the account's default
  private async resolveTargetPersona(userId: string, identityId?: string) {
    if (identityId) {
      return (await findOwnedIdentity(this.prisma, userId, identityId)).id;
    }
    const fallback = await findDefaultPersonaId(this.prisma, userId);
    if (!fallback) throw new BadRequestException('لا توجد هوية لهذا المستخدم');
    return fallback;
  }

  async changePlan(
    userId: string,
    dto: AdminChangePlanDto,
    adminUserId: string,
  ) {
    const plan = await this.prisma.plan.findUnique({
      where: { id: dto.planId },
    });
    if (!plan) throw new NotFoundException('الباقة غير موجودة');
    const identityId = await this.resolveTargetPersona(userId, dto.identityId);

    const slot = await this.prisma.userPlanSlot.create({
      data: {
        planId: plan.id,
        identityId,
        userId,
        adsRemaining: dto.adsRemaining ?? plan.maxActiveAds,
        status: SlotStatus.ACTIVE,
      },
    });
    // The plan the account shows (header, list «الاشتراك», its filter), as
    // a purchase in the app sets it (payment-fulfillment)
    await this.prisma.user.update({
      where: { id: userId },
      data: { activePlanId: plan.id },
    });

    await this.auditLog.log({
      actorAdminId: adminUserId,
      action: 'PLAN_CHANGED',
      targetType: 'PLAN',
      targetId: slot.id,
      targetUserId: userId,
      metadata: { planId: plan.id, planName: plan.name, identityId },
    });

    return this.plansService.getAccountWallet(userId);
  }

  /**
   * «منح ميزة»: N new ads for the persona (if asked) plus the benefits picked
   * (photos per ad, ad duration, priority, featured) on those ads and on the
   * persona's packages still in use, until «مدة الامتياز» (the new ads are
   * lost after it too). Then the notices the admin ticked.
   */
  async grantExceptionalFeature(
    userId: string,
    dto: AdminGrantExceptionalFeatureDto,
    adminUserId: string,
  ) {
    const persona = await this.findNoticePersona(userId, dto.identityId);
    if (!persona) throw new BadRequestException('لا توجد هوية لهذا المستخدم');
    const identityId = persona.id;

    // Through the whole chosen day
    const until = dto.expiryDate ? grantEnd(dto.expiryDate) : null;
    if (until && until <= new Date()) {
      throw new BadRequestException(
        'تاريخ انتهاء المميزات يجب أن يكون في المستقبل',
      );
    }
    const perks = {
      perkMaxImagesPerAd: dto.photosCount || null,
      perkDurationDays: dto.durationDays || null,
      perkPrioritySearch: dto.priorityVisibility ? true : null,
      perkFeatured: dto.featuredResultsVisibility ? true : null,
    };
    const hasPerks = Object.values(perks).some((v) => v != null);

    // The persona's packages still in use get the benefits too
    let upgraded = 0;
    if (hasPerks) {
      ({ count: upgraded } = await this.prisma.userPlanSlot.updateMany({
        where: { identityId, ...usableSlotWhere() },
        data: { ...perks, perksUntil: until },
      }));
    }

    if (dto.adsCount || dto.featuredAdsCount) {
      const latestSlot = await this.prisma.userPlanSlot.findFirst({
        where: { identityId },
        orderBy: { createdAt: 'desc' },
      });
      const planId =
        latestSlot?.planId ??
        (
          await this.prisma.plan.findFirst({
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
          })
        )?.id;

      if (planId) {
        const credit = (adsRemaining: number, featured: boolean) =>
          this.prisma.userPlanSlot.create({
            data: {
              planId,
              identityId,
              userId,
              adsRemaining,
              status: SlotStatus.ACTIVE,
              expiresAt: until,
              ...perks,
              // Each ad from this credit publishes featured (slotBenefits)
              ...(featured ? { perkFeatured: true } : {}),
              perksUntil: until,
            },
          });
        if (dto.adsCount) await credit(dto.adsCount, false);
        if (dto.featuredAdsCount) await credit(dto.featuredAdsCount, true);
      }
    }

    const lines = grantLines(dto, until);
    if (dto.notifyApp) {
      await this.notifyInAppBestEffort(userId, persona, lines);
    }
    if (dto.notifyEmail) {
      await this.emailBestEffort(userId, lines);
    }

    await this.auditLog.log({
      actorAdminId: adminUserId,
      action: 'EXCEPTIONAL_FEATURE_GRANTED',
      targetType: 'PLAN',
      targetUserId: userId,
      metadata: {
        identityId,
        adsCount: dto.adsCount,
        featuredAdsCount: dto.featuredAdsCount,
        photosCount: dto.photosCount,
        durationDays: dto.durationDays,
        priorityVisibility: dto.priorityVisibility,
        featuredResultsVisibility: dto.featuredResultsVisibility,
        expiryDate: dto.expiryDate,
        upgradedPackages: upgraded,
      },
    });

    return {
      message: 'تم منح المميزات الاستثنائية بنجاح',
      upgradedPackages: upgraded,
    };
  }

  /**
   * The in-app notice plus a push to the account's phones (it arrives with
   * the app closed), opening «رصيد الحساب» as the persona that got the
   * grant. Never throws: the grant already happened.
   */
  private async notifyInAppBestEffort(
    userId: string,
    persona: { id: string; type: IdentityType },
    lines: string[],
  ): Promise<void> {
    const title = GRANT_TITLE;
    const body = lines.length
      ? `${GRANT_BODY} ${lines.join('، ')}.`
      : `${GRANT_BODY}.`;
    const route =
      persona.type === IdentityType.COMPANY
        ? '/company-account-balance'
        : '/account-balance';
    try {
      await this.notificationsService.create({
        userId,
        identityId: persona.id,
        type: 'ADMIN_CUSTOM_MESSAGE',
        title,
        body,
        // The app also shows it once as a popup (AdminGrantPopup)
        data: { route, popup: true },
      });
      const sessions = await this.prisma.session.findMany({
        where: { userId, pushToken: { not: null } },
        select: { pushToken: true },
      });
      await this.push.sendToTokens(
        sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
        {
          title,
          body,
          data: {
            type: 'ADMIN_CUSTOM_MESSAGE',
            route,
            identityId: persona.id,
            popup: true,
          },
        },
      );
    } catch (error) {
      this.logger.warn(`Failed to notify user ${userId}: ${error}`);
    }
  }

  // «البريد الالكتروني»: only when the account has an email. Never throws.
  private async emailBestEffort(userId: string, lines: string[]) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });
      if (!user?.email) return;
      const list = lines.map((l) => `• ${l}`).join('<br>');
      await this.mailService.sendMail({
        to: user.email,
        subject: GRANT_TITLE,
        html: adminCustomMessageTemplate({
          userName: user.name || 'مستخدم بيوتنا',
          title: GRANT_TITLE,
          message: list ? `${GRANT_BODY}:<br>${list}` : `${GRANT_BODY}.`,
        }),
      });
    } catch (error) {
      this.logger.warn(`Failed to email user ${userId}: ${error}`);
    }
  }

  // The persona granted: the one named, else the account's default
  private async findNoticePersona(
    userId: string,
    identityId?: string,
  ): Promise<{ id: string; type: IdentityType } | null> {
    if (identityId) return findOwnedIdentity(this.prisma, userId, identityId);
    const id = await findDefaultPersonaId(this.prisma, userId);
    if (!id) return null;
    return this.prisma.identity.findFirst({
      where: { id, userId },
      select: { id: true, type: true },
    });
  }
}

const GRANT_TITLE = 'مميزات استثنائية';
const GRANT_BODY = 'قامت الإدارة بمنح حسابك مميزات استثنائية';

/** The day after the chosen date (UTC): the grant lasts through that day. */
export function grantEnd(date: string): Date {
  const end = new Date(date.slice(0, 10) + 'T00:00:00.000Z');
  end.setUTCDate(end.getUTCDate() + 1);
  return end;
}

/** What was granted, in words, for the notice and the email. */
export function grantLines(
  dto: AdminGrantExceptionalFeatureDto,
  until: Date | null,
): string[] {
  const lines: string[] = [];
  if (dto.adsCount) lines.push(`${dto.adsCount} إعلان`);
  if (dto.featuredAdsCount) lines.push(`${dto.featuredAdsCount} إعلان مميز`);
  if (dto.photosCount) lines.push(`حتى ${dto.photosCount} صورة لكل إعلان`);
  if (dto.durationDays) lines.push(`مدة نشر ${dto.durationDays} يوم`);
  if (dto.priorityVisibility) lines.push('أولوية الظهور');
  if (dto.featuredResultsVisibility) lines.push('الظهور في النتائج المميزة');
  if (until) {
    const last = new Date(until.getTime() - 1);
    lines.push(
      `حتى ${last.getUTCDate()}/${last.getUTCMonth() + 1}/${last.getUTCFullYear()}`,
    );
  }
  return lines;
}
