import { Injectable, Logger } from '@nestjs/common';
import { AdminActionType, AdminActorType, Prisma } from '@prisma/client';
import * as Sentry from '@sentry/nestjs';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  currentRequestAdminRoles,
  currentRequestOrigin,
} from '../../../../core/observability/request-context';
import { auditTargetLabels } from './audit-target-label.rules';

/**
 * Actions only the new log knows (AdminAuditEvent.action is a string). The
 * old AdminActionType values are written to both logs.
 */
export const ADMIN_AUDIT_ONLY_ACTIONS = [
  'ADMIN_SIGNED_IN',
  'ADMIN_SIGN_IN_FAILED',
  'USERS_EXPORTED',
  'ADMIN_ROLES_CHANGED',
  'USER_DELETED',
  'ADMIN_ROLES_SEEDED',
  'ADMIN_PORTAL_SESSION_STARTED',
  'ADMIN_TWO_STEP_ENABLED',
  'ADMIN_TWO_STEP_FAILED',
  'ADMIN_TWO_STEP_RESET',
  'ADMIN_BACKUP_CODE_USED',
  'ADMIN_BACKUP_CODES_RENEWED',
  // «مراجعة مقدمي الخدمة» (plan individual-providers, step 3)
  'PROVIDER_APPROVED',
  'PROVIDER_CHANGES_REQUESTED',
  'PROVIDER_REJECTED',
  'PROVIDER_ID_IMAGE_VIEWED',
  'PROVIDER_ID_IMAGES_DELETED',
] as const;

export type AdminAuditAction =
  AdminActionType | (typeof ADMIN_AUDIT_ONLY_ACTIONS)[number];

const LEGACY_ACTIONS = new Set<string>(Object.values(AdminActionType));

function isLegacyAction(action: AdminAuditAction): action is AdminActionType {
  return LEGACY_ACTIONS.has(action);
}

export interface AdminAuditLogParams {
  actorAdminId?: string;
  actorType?: AdminActorType;
  action: AdminAuditAction;
  targetType: string;
  targetId?: string;
  targetUserId?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  // Defaults to the request being handled (sign-in passes its own)
  ip?: string;
  userAgent?: string;
}

export interface AdminAuditQuery {
  actorUserId?: string;
  action?: string;
  targetType?: string;
  targetId?: string;
  targetUserId?: string;
  ip?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}

export interface AdminAuditChainStatus {
  ok: boolean;
  checked: number;
  firstBrokenSeq: string | null;
  problem: 'hash' | 'link' | null;
  checkedAt: string;
}

type Db = Prisma.TransactionClient | PrismaService;

@Injectable()
export class AdminAuditLogService {
  private readonly logger = new Logger(AdminAuditLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Strict: writes the entry or throws. Pass the action's transaction so the
   * entry and the change commit together, or neither does.
   */
  async record(params: AdminAuditLogParams, tx?: Prisma.TransactionClient) {
    if (tx) {
      await this.write(tx, params);
      return;
    }
    await this.prisma.$transaction((t) => this.write(t, params));
  }

  /**
   * For an action that has already happened outside a transaction: a failed
   * write can't undo it, so it doesn't fail the request, but it is never
   * silent: an error in the log and in Sentry, with what was lost.
   */
  async log(params: AdminAuditLogParams): Promise<void> {
    try {
      await this.record(params);
    } catch (error) {
      this.logger.error(
        `Audit entry NOT written (${params.action} ${params.targetType}:${params.targetId ?? '-'} by ${params.actorAdminId ?? 'system'}): ${String(error)}`,
      );
      Sentry.captureException(error, {
        tags: { area: 'admin-audit' },
        extra: {
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId,
          actorAdminId: params.actorAdminId,
        },
      });
    }
  }

  private async write(
    db: Prisma.TransactionClient,
    params: AdminAuditLogParams,
  ) {
    const origin = currentRequestOrigin();
    const actorType =
      params.actorType ??
      (params.actorAdminId ? AdminActorType.ADMIN : AdminActorType.SYSTEM);
    const metadata = params.metadata as Prisma.InputJsonValue | undefined;

    // The old log still feeds the user page's السجل tab and GET /admin/logs
    let legacyLogId: string | undefined;
    if (isLegacyAction(params.action)) {
      const legacy = await db.adminActionLog.create({
        data: {
          actorType,
          actorAdminId: params.actorAdminId,
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId,
          targetUserId: params.targetUserId,
          metadata,
        },
        select: { id: true },
      });
      legacyLogId = legacy.id;
    }

    // seq, at, prevHash and hash are set by the database trigger
    await db.adminAuditEvent.create({
      data: {
        actorType,
        actorUserId: params.actorAdminId,
        actorRoleKeys: await this.actorRoles(db, params.actorAdminId),
        ip: params.ip ?? origin.ip,
        userAgent: (params.userAgent ?? origin.userAgent)?.slice(0, 300),
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        targetUserId: params.targetUserId,
        reason: params.reason,
        metadata,
        legacyLogId,
      },
    });
  }

  private async actorRoles(db: Db, actorId?: string): Promise<string[]> {
    if (!actorId) return [];
    const fromGuard = currentRequestAdminRoles();
    if (fromGuard) return fromGuard;
    const rows = await db.adminRoleAssignment.findMany({
      where: { userId: actorId },
      select: { role: { select: { key: true } } },
    });
    return rows.map((r) => r.role.key).sort();
  }

  // ── Reading ────────────────────────────────────────────────────────────

  async getLogsForUser(targetUserId: string, page = 1, limit = 10) {
    return this.page({ targetUserId }, page, limit);
  }

  /** Every admin action, newest first (the السجل page and the dashboard's اخر الانشطة). */
  async getLogs(page = 1, limit = 20, action?: AdminActionType) {
    return this.page(action ? { action } : {}, page, limit);
  }

  /**
   * The new log (GET /admin/audit), newest first, filtered on the server:
   * actor, action, target, IP and a date range. Old AdminActionLog rows are
   * in it too (copied by the migration, marked legacy).
   */
  async query(q: AdminAuditQuery) {
    const where: Prisma.AdminAuditEventWhereInput = {
      ...(q.actorUserId ? { actorUserId: q.actorUserId } : {}),
      ...(q.action ? { action: q.action } : {}),
      ...(q.targetType ? { targetType: q.targetType } : {}),
      ...(q.targetId ? { targetId: q.targetId } : {}),
      ...(q.targetUserId ? { targetUserId: q.targetUserId } : {}),
      ...(q.ip ? { ip: q.ip } : {}),
      ...(q.from || q.to
        ? {
            at: {
              ...(q.from ? { gte: q.from } : {}),
              ...(q.to ? { lt: q.to } : {}),
            },
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.adminAuditEvent.findMany({
        where,
        orderBy: { seq: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.adminAuditEvent.count({ where }),
    ]);

    const userIds = [
      ...new Set(
        rows
          .flatMap((r) => [r.actorUserId, r.targetUserId])
          .filter((id): id is string => !!id),
      ),
    ];
    const [users, labels] = await Promise.all([
      userIds.length
        ? this.prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, email: true },
          })
        : Promise.resolve<
            { id: string; name: string | null; email: string | null }[]
          >([]),
      auditTargetLabels(
        this.prisma,
        rows.map((r) => ({
          id: r.id,
          targetType: r.targetType ?? '',
          targetId: r.targetId,
          metadata: r.metadata,
        })),
      ),
    ]);
    const names = new Map(
      users.map((u): [string, string | null] => [
        u.id,
        u.name || u.email || null,
      ]),
    );

    return {
      data: rows.map((r) => ({
        id: r.id,
        seq: r.seq.toString(),
        at: r.at.toISOString(),
        actorType: r.actorType,
        actor: r.actorUserId
          ? {
              id: r.actorUserId,
              // A deleted account keeps its id here, with no name
              name: names.get(r.actorUserId) ?? null,
            }
          : null,
        actorRoleKeys: r.actorRoleKeys,
        ip: r.ip,
        userAgent: r.userAgent,
        action: r.action,
        targetType: r.targetType,
        targetId: r.targetId,
        targetLabel: labels.get(r.id) ?? null,
        targetUser: r.targetUserId
          ? { id: r.targetUserId, name: names.get(r.targetUserId) ?? null }
          : null,
        reason: r.reason,
        metadata: r.metadata,
      })),
      meta: {
        total,
        currentPage: q.page,
        limit: q.limit,
        totalPages: Math.ceil(total / q.limit) || 1,
      },
    };
  }

  /** Recomputes the whole hash chain in the database (admin_audit_verify()). */
  async verifyChain(): Promise<AdminAuditChainStatus> {
    const [row] = await this.prisma.$queryRaw<
      {
        checked: bigint;
        firstBrokenSeq: bigint | null;
        problem: string | null;
      }[]
    >`SELECT "checked", "firstBrokenSeq", "problem" FROM admin_audit_verify()`;
    const problem =
      row?.problem === 'hash' || row?.problem === 'link' ? row.problem : null;
    return {
      ok: !row?.firstBrokenSeq,
      checked: Number(row?.checked ?? 0),
      firstBrokenSeq: row?.firstBrokenSeq?.toString() ?? null,
      problem,
      checkedAt: new Date().toISOString(),
    };
  }

  private async page(
    where: Prisma.AdminActionLogWhereInput,
    page: number,
    limit: number,
  ) {
    const [rows, total] = await Promise.all([
      this.prisma.adminActionLog.findMany({
        where,
        include: {
          actorAdmin: { select: { id: true, name: true, email: true } },
          targetUser: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.adminActionLog.count({ where }),
    ]);
    const labels = await auditTargetLabels(this.prisma, rows);

    return {
      data: rows.map((row) => ({
        id: row.id,
        action: row.action,
        targetType: row.targetType,
        targetId: row.targetId,
        // «شقة للبيع بالسالمية», «الباقة الفضية»… (the table's second line)
        targetLabel: labels.get(row.id) ?? null,
        actorType: row.actorType,
        actorAdmin: row.actorAdmin
          ? {
              id: row.actorAdmin.id,
              name: row.actorAdmin.name || row.actorAdmin.email || 'مشرف',
            }
          : null,
        targetUser: row.targetUser
          ? {
              id: row.targetUser.id,
              name: row.targetUser.name || row.targetUser.email || null,
            }
          : null,
        metadata: row.metadata,
        createdAt: row.createdAt.toISOString(),
      })),
      meta: {
        total,
        currentPage: page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }
}
