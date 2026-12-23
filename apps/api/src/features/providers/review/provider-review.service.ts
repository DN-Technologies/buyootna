import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma, ProviderIdentityCheck, ProviderStatus } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { StorageService } from '../../../core/storage/storage.service';
import { AdminAuditLogService } from '../../admin/services/audit/admin-audit-log.service';
import { providerBadge } from '../provider-badge';
import { PROVIDER_TRADES } from '../trades';
import {
  ID_ISSUE_FIELDS,
  IdImageSide,
  PROFILE_ISSUE_FIELDS,
  ProviderRejectDto,
  ProviderRequestChangesDto,
  ProviderReviewQueryDto,
  REVIEW_REASON_MAX,
} from './provider-review.dto';
import { ProviderNotifierService } from './provider-notifier.service';
import {
  ID_CHECK_PREFIX,
  ID_IMAGES_KEEP_DAYS,
} from './provider-id-retention.service';

/** A signed link to an ID image lives this long (the portal asks per view). */
export const ID_IMAGE_URL_SECONDS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;
const KEY_OF: Record<IdImageSide, 'frontKey' | 'backKey' | 'selfieKey'> = {
  front: 'frontKey',
  back: 'backKey',
  selfie: 'selfieKey',
};
const PROFILE_FIELDS = new Set<string>(PROFILE_ISSUE_FIELDS);
const ID_FIELDS = new Set<string>(ID_ISSUE_FIELDS);

const TRADE_LABEL = new Map(PROVIDER_TRADES.map((t) => [t.id, t.label]));
const SERVICE_LABEL = new Map(
  PROVIDER_TRADES.flatMap((t) => t.services.map((s) => [s.id, s.label])),
);

const USER_SELECT = {
  id: true,
  name: true,
  phone: true,
  email: true,
  createdAt: true,
  isBlocked: true,
  isDisabled: true,
} as const;

type Issues = Record<string, string>;

/**
 * «مراجعة مقدمي الخدمة»: the admin's queue of provider applications, each
 * with its profile and civil ID check; approve, ask for changes, or reject
 * (each audited in the decision's transaction, then the provider is told).
 * The ID images are only ever served as short-lived signed links, each view
 * audited first.
 */
@Injectable()
export class ProviderReviewService {
  private readonly logger = new Logger(ProviderReviewService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AdminAuditLogService,
    private readonly notifier: ProviderNotifierService,
  ) {}

  async list(query: ProviderReviewQueryDto) {
    const status = query.status ?? 'PENDING';
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const search = query.search?.trim();
    const digits = search?.replace(/[٠-٩]/g, (d) =>
      String(d.charCodeAt(0) - 0x0660),
    );

    const where: Prisma.ProviderIdentityDataWhereInput = {
      // A sign-up not sent yet isn't the admins' business
      status: status === 'ALL' ? { not: 'DRAFT' } : status,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { identity: { user: { phone: { contains: digits } } } },
              {
                identity: {
                  providerChecks: { some: { civilIdNumber: digits } },
                },
              },
            ],
          }
        : {}),
    };

    const [rows, total, grouped] = await Promise.all([
      this.prisma.providerIdentityData.findMany({
        where,
        // The oldest waiting first: it has waited longest
        orderBy:
          status === 'PENDING'
            ? [{ submittedAt: 'asc' }, { createdAt: 'asc' }]
            : [{ updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          identity: {
            select: {
              user: { select: USER_SELECT },
              providerChecks: { orderBy: { createdAt: 'desc' }, take: 1 },
            },
          },
        },
      }),
      this.prisma.providerIdentityData.count({ where }),
      this.prisma.providerIdentityData.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    const counts: Record<ProviderStatus, number> = {
      DRAFT: 0,
      PENDING: 0,
      CHANGES_REQUESTED: 0,
      APPROVED: 0,
      REJECTED: 0,
    };
    for (const g of grouped) counts[g.status] = g._count._all;

    return {
      data: rows.map((row) => {
        const check = row.identity.providerChecks[0] ?? null;
        return {
          identityId: row.identityId,
          userId: row.identity.user.id,
          name: row.name,
          avatarUrl: row.avatarUrl,
          phone: row.identity.user.phone,
          mainTrade: row.mainTrade,
          mainTradeLabel: TRADE_LABEL.get(row.mainTrade) ?? row.mainTrade,
          status: row.status,
          submittedAt: row.submittedAt,
          reviewedAt: row.reviewedAt,
          checkStatus: check?.status ?? null,
          badge: providerBadge(row.status, check),
        };
      }),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      counts,
    };
  }

  /** One application: the profile, the account, and every ID check sent. */
  async detail(identityId: string) {
    const row = await this.prisma.providerIdentityData.findUnique({
      where: { identityId },
      include: {
        identity: {
          select: {
            user: { select: USER_SELECT },
            providerChecks: { orderBy: { createdAt: 'desc' } },
          },
        },
      },
    });
    if (!row) throw new NotFoundException('ملف مزود الخدمة غير موجود');
    const { identity, ...profile } = row;
    return {
      ...profile,
      user: identity.user,
      mainTradeLabel: TRADE_LABEL.get(row.mainTrade) ?? row.mainTrade,
      tradeLabels: row.trades.map((t) => TRADE_LABEL.get(t) ?? t),
      serviceLabels: row.services.map((s) => SERVICE_LABEL.get(s) ?? s),
      badge: providerBadge(row.status, identity.providerChecks[0] ?? null),
      checks: identity.providerChecks.map((c) => this.checkView(c)),
    };
  }

  /** «اعتماد»: listed, and «موثّق» while the civil ID is valid. */
  async approve(identityId: string, adminId: string) {
    const { data, check } = await this.pending(identityId);
    if (
      !check ||
      !(
        check.status === 'APPROVED' ||
        (check.status === 'PENDING' &&
          check.frontKey &&
          check.backKey &&
          check.selfieKey)
      )
    ) {
      throw new BadRequestException(
        'لا يمكن الاعتماد: تحقق الهوية غير مكتمل',
      );
    }
    if (!check.civilIdExpiry || check.civilIdExpiry.getTime() <= Date.now()) {
      throw new BadRequestException(
        'لا يمكن الاعتماد: البطاقة المدنية منتهية أو بلا تاريخ انتهاء، اطلب تعديلها',
      );
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await this.moveFromPending(tx, identityId, {
        status: 'APPROVED',
        approvedAt: now,
        reviewedAt: now,
        reviewedById: adminId,
        reviewIssues: Prisma.DbNull,
      });
      if (check.status === 'PENDING') {
        await tx.providerIdentityCheck.update({
          where: { id: check.id },
          data: {
            status: 'APPROVED',
            reviewedAt: now,
            reviewedById: adminId,
            issues: Prisma.DbNull,
          },
        });
      }
      await this.audit.record(
        {
          actorAdminId: adminId,
          action: 'PROVIDER_APPROVED',
          targetType: 'PROVIDER',
          targetId: identityId,
          targetUserId: data.identity.userId,
          metadata: { checkId: check.id },
        },
        tx,
      );
    });
    await this.notifier.notify(data.identity.userId, identityId, 'approved');
    return this.detail(identityId);
  }

  /**
   * «طلب تعديل»: back to the provider with a reason per field; they fix it
   * in the app and send again. Naming an ID field (front, back, selfie,
   * civil ID number or expiry) means a new ID check; otherwise the check
   * sent is taken as confirmed and needn't be sent again.
   */
  async requestChanges(
    identityId: string,
    dto: ProviderRequestChangesDto,
    adminId: string,
  ) {
    const issues = this.cleanIssues(dto.issues);
    const profileIssues: Issues = {};
    const idIssues: Issues = {};
    for (const [field, reason] of Object.entries(issues)) {
      (ID_FIELDS.has(field) ? idIssues : profileIssues)[field] = reason;
    }
    const { data, check } = await this.pending(identityId);
    const idChanges = Object.keys(idIssues).length > 0;

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await this.moveFromPending(tx, identityId, {
        status: 'CHANGES_REQUESTED',
        reviewedAt: now,
        reviewedById: adminId,
        reviewIssues: Object.keys(profileIssues).length
          ? profileIssues
          : Prisma.DbNull,
      });
      if (check && (idChanges || check.status === 'PENDING')) {
        await tx.providerIdentityCheck.update({
          where: { id: check.id },
          data: idChanges
            ? {
                status: 'CHANGES_REQUESTED',
                issues: idIssues,
                reviewedAt: now,
                reviewedById: adminId,
              }
            : {
                status: 'APPROVED',
                issues: Prisma.DbNull,
                reviewedAt: now,
                reviewedById: adminId,
              },
        });
      }
      await this.audit.record(
        {
          actorAdminId: adminId,
          action: 'PROVIDER_CHANGES_REQUESTED',
          targetType: 'PROVIDER',
          targetId: identityId,
          targetUserId: data.identity.userId,
          reason: Object.entries(issues)
            .map(([f, r]) => `${f}: ${r}`)
            .join('\n'),
          metadata: {
            fields: Object.keys(issues),
            checkId: check?.id ?? null,
            newIdCheckNeeded: idChanges,
          },
        },
        tx,
      );
    });
    await this.notifier.notify(
      data.identity.userId,
      identityId,
      'changes-requested',
    );
    return this.detail(identityId);
  }

  /**
   * «رفض»: not listed, and the profile can't be edited. Its ID checks are
   * closed too (so the civil ID isn't held), and their images go 90 days
   * from now.
   */
  async reject(identityId: string, dto: ProviderRejectDto, adminId: string) {
    const reason = dto.reason?.trim();
    if (!reason) throw new BadRequestException('اكتب سبب الرفض');
    const data = await this.prisma.providerIdentityData.findUnique({
      where: { identityId },
      include: { identity: { select: { userId: true } } },
    });
    if (!data) throw new NotFoundException('ملف مزود الخدمة غير موجود');
    const from: ProviderStatus[] = ['PENDING', 'CHANGES_REQUESTED'];
    if (!from.includes(data.status)) {
      throw new ConflictException('هذا الطلب ليس بانتظار المراجعة');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      const moved = await tx.providerIdentityData.updateMany({
        where: { identityId, status: { in: from } },
        data: {
          status: 'REJECTED',
          reviewedAt: now,
          reviewedById: adminId,
          reviewIssues: { note: reason },
        },
      });
      if (moved.count === 0) {
        throw new ConflictException('هذا الطلب ليس بانتظار المراجعة');
      }
      await tx.providerIdentityCheck.updateMany({
        where: { identityId, status: { in: ['DRAFT', 'PENDING', 'APPROVED'] } },
        data: { status: 'REJECTED', reviewedAt: now, reviewedById: adminId },
      });
      await this.audit.record(
        {
          actorAdminId: adminId,
          action: 'PROVIDER_REJECTED',
          targetType: 'PROVIDER',
          targetId: identityId,
          targetUserId: data.identity.userId,
          reason,
        },
        tx,
      );
    });
    await this.notifier.notify(data.identity.userId, identityId, 'rejected');
    return this.detail(identityId);
  }

  /**
   * One ID image as a signed link valid for 60 seconds and never cached.
   * The view is written to the audit log first: if that fails, no link.
   */
  async imageUrl(
    identityId: string,
    checkId: string,
    side: IdImageSide,
    adminId: string,
  ) {
    const check = await this.prisma.providerIdentityCheck.findFirst({
      where: { id: checkId, identityId },
      include: { identity: { select: { userId: true } } },
    });
    const key = check?.[KEY_OF[side]];
    if (!check || !key) {
      throw new NotFoundException('الصورة غير موجودة أو تم حذفها');
    }
    // A signed link names the key: it must not also open without signing
    if (await this.storage.isPubliclyReadable(key)) {
      this.logger.error(
        `Provider ID image ${check.id}/${side} is publicly readable: add ${ID_CHECK_PREFIX}* to the bucket policy's NotResource`,
      );
      throw new ServiceUnavailableException(
        'لا يمكن عرض صور الهوية: التخزين غير محمي، راجع إعدادات التخزين',
      );
    }
    await this.audit.record({
      actorAdminId: adminId,
      action: 'PROVIDER_ID_IMAGE_VIEWED',
      targetType: 'PROVIDER_ID_CHECK',
      targetId: check.id,
      targetUserId: check.identity.userId,
      metadata: { identityId, side },
    });
    return {
      url: await this.storage.signedMediaUrl(key, ID_IMAGE_URL_SECONDS),
      expiresInSeconds: ID_IMAGE_URL_SECONDS,
    };
  }

  // --- helpers ---

  /** The application, waiting for a decision, and its latest ID check. */
  private async pending(identityId: string) {
    const data = await this.prisma.providerIdentityData.findUnique({
      where: { identityId },
      include: { identity: { select: { userId: true } } },
    });
    if (!data) throw new NotFoundException('ملف مزود الخدمة غير موجود');
    if (data.status !== 'PENDING') {
      throw new ConflictException('هذا الطلب ليس بانتظار المراجعة');
    }
    const check = await this.prisma.providerIdentityCheck.findFirst({
      where: { identityId },
      orderBy: { createdAt: 'desc' },
    });
    return { data, check };
  }

  // Two admins deciding at once: the second finds it decided
  private async moveFromPending(
    tx: Prisma.TransactionClient,
    identityId: string,
    data: Prisma.ProviderIdentityDataUpdateManyMutationInput,
  ) {
    const moved = await tx.providerIdentityData.updateMany({
      where: { identityId, status: 'PENDING' },
      data,
    });
    if (moved.count === 0) {
      throw new ConflictException('هذا الطلب ليس بانتظار المراجعة');
    }
  }

  private cleanIssues(input: unknown): Issues {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('حدد البيانات المطلوب تعديلها');
    }
    const out: Issues = {};
    for (const [field, value] of Object.entries(input)) {
      if (!PROFILE_FIELDS.has(field) && !ID_FIELDS.has(field)) {
        throw new BadRequestException(`حقل غير معروف: ${field}`);
      }
      if (typeof value !== 'string') {
        throw new BadRequestException('حدد البيانات المطلوب تعديلها');
      }
      const reason = value.trim();
      if (!reason) continue;
      if (reason.length > REVIEW_REASON_MAX) {
        throw new BadRequestException(
          `السبب طويل جداً (${REVIEW_REASON_MAX} حرف كحد أقصى)`,
        );
      }
      out[field] = reason;
    }
    if (!Object.keys(out).length) {
      throw new BadRequestException('حدد البيانات المطلوب تعديلها');
    }
    return out;
  }

  private checkView(c: ProviderIdentityCheck) {
    return {
      id: c.id,
      status: c.status,
      civilIdNumber: c.civilIdNumber,
      civilIdExpiry: c.civilIdExpiry,
      declarationAt: c.declarationAt,
      submittedAt: c.submittedAt,
      reviewedAt: c.reviewedAt,
      reviewedById: c.reviewedById,
      issues: c.issues,
      // Whether each image is still there, never its key
      images: {
        front: !!c.frontKey,
        back: !!c.backKey,
        selfie: !!c.selfieKey,
      },
      imagesDeletedAt: c.imagesDeletedAt,
      imagesDeleteAfter: c.reviewedAt
        ? new Date(c.reviewedAt.getTime() + ID_IMAGES_KEEP_DAYS * DAY_MS)
        : null,
    };
  }
}
