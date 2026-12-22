import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import type {
  JwtPayload,
  RequestUser,
} from '../../../auth/strategies/jwt.strategy';
import { AdminAuditLogService } from '../../services/audit/admin-audit-log.service';
import { OWNER_ROLE_KEY } from '../admin-permissions';
import { AdminAccessService } from '../admin-access.service';
import {
  ADMIN_PORTAL_TOKEN_TTL,
  ADMIN_PORTAL_TOKEN_TTL_MS,
  twoStepRequiredFrom,
  twoStepRequiredNow,
} from './admin-portal';
import {
  decryptSecret,
  encryptSecret,
  hashBackupCode,
  newBackupCodes,
} from './two-step-crypto';
import { matchTotp, newTotpSecret, otpauthUrl } from './totp';

const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

export interface PortalSession {
  access_token: string;
  expiresAt: string;
  twoStep: boolean;
  twoStepRequired: boolean;
}

@Injectable()
export class AdminTwoStepService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AdminAuditLogService,
    private readonly access: AdminAccessService,
  ) {}

  private now() {
    return new Date();
  }

  /** GET /admin/two-step: is it on, is it required, codes left. */
  async status(userId: string) {
    const row = await this.prisma.adminTwoStep.findUnique({
      where: { userId },
      select: { enabledAt: true, backupCodeHashes: true },
    });
    const from = twoStepRequiredFrom();
    return {
      enabled: !!row?.enabledAt,
      enabledAt: row?.enabledAt?.toISOString() ?? null,
      backupCodesLeft: row?.enabledAt ? row.backupCodeHashes.length : 0,
      requiredFrom: from?.toISOString() ?? null,
      requiredNow: twoStepRequiredNow(this.now()),
    };
  }

  private sign(admin: RequestUser, twoStep: boolean): PortalSession {
    const payload: JwtPayload = {
      sub: admin.userId,
      ident: admin.identityId,
      type: admin.identityType,
      ...(admin.sessionId ? { sid: admin.sessionId } : {}),
      portal: 'admin',
      twoStep,
    };
    return {
      access_token: this.jwt.sign(payload, {
        expiresIn: ADMIN_PORTAL_TOKEN_TTL,
      }),
      expiresAt: new Date(
        this.now().getTime() + ADMIN_PORTAL_TOKEN_TTL_MS,
      ).toISOString(),
      twoStep,
      twoStepRequired: twoStepRequiredNow(this.now()),
    };
  }

  /**
   * Checks a 6-digit code or a backup code against an enabled 2-step,
   * counting wrong tries (5 lock it for 15 minutes). A used backup code is
   * removed; a used 30-second step can't be used again.
   */
  private async verifyCode(userId: string, code: string | undefined) {
    const row = await this.prisma.adminTwoStep.findUnique({
      where: { userId },
    });
    if (!row?.enabledAt)
      throw new BadRequestException('التحقق بخطوتين غير مفعّل');
    const now = this.now();
    if (row.lockedUntil && row.lockedUntil > now) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'ADMIN_TWO_STEP_LOCKED',
        message: 'محاولات خاطئة كثيرة. حاول مرة أخرى بعد 15 دقيقة',
        lockedUntil: row.lockedUntil.toISOString(),
      });
    }
    const given = (code ?? '').trim();
    if (!given) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'ADMIN_TWO_STEP_CODE_NEEDED',
        message: 'أدخل رمز التحقق من تطبيق المصادقة',
      });
    }

    const step = matchTotp(decryptSecret(row.secret), given, now.getTime());
    if (
      step !== null &&
      (row.lastUsedStep === null || step > row.lastUsedStep)
    ) {
      await this.prisma.adminTwoStep.update({
        where: { userId },
        data: { lastUsedStep: step, failedAttempts: 0, lockedUntil: null },
      });
      return { usedBackupCode: false };
    }

    const hash = hashBackupCode(given);
    if (step === null && row.backupCodeHashes.includes(hash)) {
      // Only removes it if it's still there, so two tries at once can't both use it
      const used = await this.prisma.adminTwoStep.updateMany({
        where: { userId, backupCodeHashes: { has: hash } },
        data: {
          backupCodeHashes: row.backupCodeHashes.filter((h) => h !== hash),
          failedAttempts: 0,
          lockedUntil: null,
        },
      });
      if (used.count === 1) {
        await this.audit.log({
          actorAdminId: userId,
          action: 'ADMIN_BACKUP_CODE_USED',
          targetType: 'ADMIN',
          targetId: userId,
          metadata: { left: row.backupCodeHashes.length - 1 },
        });
        return { usedBackupCode: true };
      }
    }

    const failed = row.failedAttempts + 1;
    const lock = failed >= MAX_FAILED;
    await this.prisma.adminTwoStep.update({
      where: { userId },
      data: {
        failedAttempts: lock ? 0 : failed,
        lockedUntil: lock ? new Date(now.getTime() + LOCK_MS) : null,
      },
    });
    await this.audit.log({
      actorAdminId: userId,
      action: 'ADMIN_TWO_STEP_FAILED',
      targetType: 'ADMIN',
      targetId: userId,
      metadata: { locked: lock },
    });
    throw new BadRequestException({
      statusCode: 400,
      code: 'ADMIN_TWO_STEP_INVALID',
      message: 'رمز التحقق غير صحيح',
    });
  }

  /**
   * POST /admin/session: swaps the app's token (after the password) for the
   * portal's 8-hour token. With 2-step on, the code is required.
   */
  async startSession(
    admin: RequestUser,
    code?: string,
  ): Promise<PortalSession> {
    const row = await this.prisma.adminTwoStep.findUnique({
      where: { userId: admin.userId },
      select: { enabledAt: true },
    });
    let usedBackupCode = false;
    if (row?.enabledAt) {
      ({ usedBackupCode } = await this.verifyCode(admin.userId, code));
    }
    const twoStep = !!row?.enabledAt;
    await this.audit.log({
      actorAdminId: admin.userId,
      action: 'ADMIN_PORTAL_SESSION_STARTED',
      targetType: 'ADMIN',
      targetId: admin.userId,
      metadata: { sessionId: admin.sessionId ?? null, twoStep, usedBackupCode },
    });
    return this.sign(admin, twoStep);
  }

  /** POST /admin/two-step/setup: a new secret for the QR code (not on yet). */
  async startSetup(admin: RequestUser) {
    const existing = await this.prisma.adminTwoStep.findUnique({
      where: { userId: admin.userId },
      select: { enabledAt: true },
    });
    if (existing?.enabledAt) {
      throw new ConflictException({
        statusCode: 409,
        code: 'ADMIN_TWO_STEP_ALREADY_ON',
        message: 'التحقق بخطوتين مفعّل بالفعل',
      });
    }
    const secret = newTotpSecret();
    const encrypted = encryptSecret(secret);
    await this.prisma.adminTwoStep.upsert({
      where: { userId: admin.userId },
      create: { userId: admin.userId, secret: encrypted },
      update: {
        secret: encrypted,
        lastUsedStep: null,
        failedAttempts: 0,
        lockedUntil: null,
        backupCodeHashes: [],
      },
    });
    const account = admin.user.email || admin.user.phone || admin.userId;
    return { secret, otpauthUrl: otpauthUrl(secret, account) };
  }

  /**
   * POST /admin/two-step/confirm: the first code from the app turns 2-step
   * on. Returns the 10 backup codes (shown once) and a portal token that has
   * passed 2-step, so the admin carries on without signing in again.
   */
  async confirmSetup(admin: RequestUser, code: string) {
    const row = await this.prisma.adminTwoStep.findUnique({
      where: { userId: admin.userId },
    });
    if (!row) throw new BadRequestException('ابدأ إعداد التحقق بخطوتين أولاً');
    if (row.enabledAt) {
      throw new ConflictException({
        statusCode: 409,
        code: 'ADMIN_TWO_STEP_ALREADY_ON',
        message: 'التحقق بخطوتين مفعّل بالفعل',
      });
    }
    const step = matchTotp(
      decryptSecret(row.secret),
      code ?? '',
      this.now().getTime(),
    );
    if (step === null) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'ADMIN_TWO_STEP_INVALID',
        message: 'رمز التحقق غير صحيح. تأكد من وقت جهازك وحاول مرة أخرى',
      });
    }
    const codes = newBackupCodes();
    await this.prisma.$transaction(async (tx) => {
      await tx.adminTwoStep.update({
        where: { userId: admin.userId },
        data: {
          enabledAt: this.now(),
          lastUsedStep: step,
          backupCodeHashes: codes.map(hashBackupCode),
          failedAttempts: 0,
          lockedUntil: null,
        },
      });
      await this.audit.record(
        {
          actorAdminId: admin.userId,
          action: 'ADMIN_TWO_STEP_ENABLED',
          targetType: 'ADMIN',
          targetId: admin.userId,
        },
        tx,
      );
    });
    return { backupCodes: codes, session: this.sign(admin, true) };
  }

  /** POST /admin/two-step/backup-codes: 10 new codes (the old ones stop working); needs a current code. */
  async regenerateBackupCodes(admin: RequestUser, code: string) {
    await this.verifyCode(admin.userId, code);
    const codes = newBackupCodes();
    await this.prisma.$transaction(async (tx) => {
      await tx.adminTwoStep.update({
        where: { userId: admin.userId },
        data: { backupCodeHashes: codes.map(hashBackupCode) },
      });
      await this.audit.record(
        {
          actorAdminId: admin.userId,
          action: 'ADMIN_BACKUP_CODES_RENEWED',
          targetType: 'ADMIN',
          targetId: admin.userId,
        },
        tx,
      );
    });
    return { backupCodes: codes };
  }

  /**
   * DELETE /admin/team/:userId/two-step: an Owner turns another admin's
   * 2-step off (lost phone); they set it up again at their next sign-in.
   * Audited with the reason, in the same transaction.
   */
  async resetForAdmin(actorId: string, targetUserId: string, reason?: string) {
    const actor = await this.access.grantsFor(actorId);
    if (!actor.roleKeys.includes(OWNER_ROLE_KEY)) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'OWNER_ONLY',
        message: 'إعادة ضبط التحقق بخطوتين للمالك فقط',
      });
    }
    if (actorId === targetUserId) {
      throw new BadRequestException('لا يمكنك إعادة ضبط التحقق بخطوتين لحسابك');
    }
    await this.prisma.$transaction(async (tx) => {
      const removed = await tx.adminTwoStep.deleteMany({
        where: { userId: targetUserId },
      });
      if (removed.count === 0) {
        throw new NotFoundException('هذا المشرف لم يفعّل التحقق بخطوتين');
      }
      await this.audit.record(
        {
          actorAdminId: actorId,
          action: 'ADMIN_TWO_STEP_RESET',
          targetType: 'ADMIN',
          targetId: targetUserId,
          targetUserId,
          ...(reason?.trim() ? { reason: reason.trim() } : {}),
        },
        tx,
      );
    });
    return { ok: true };
  }
}
