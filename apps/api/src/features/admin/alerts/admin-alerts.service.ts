import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import { ALERT_RULES, effectiveThreshold, ruleDef } from './alert-rules';
import { eventLine } from './alerts-email';

export type AlertEventState = 'open' | 'resolved' | 'all';

/** The Alert Centre's reads and the admin's changes (P2-6). */
@Injectable()
export class AdminAlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AdminAuditLogService,
  ) {}

  async rules() {
    const [overrides, open] = await Promise.all([
      this.prisma.adminAlertRule.findMany(),
      this.prisma.adminAlertEvent.groupBy({
        by: ['ruleKey'],
        where: { resolvedAt: null },
        _count: { _all: true },
      }),
    ]);
    const byKey = new Map(overrides.map((o) => [o.key, o]));
    const openByKey = new Map(open.map((o) => [o.ruleKey, o._count._all]));
    return {
      rules: ALERT_RULES.map((r) => {
        const o = byKey.get(r.key);
        return {
          ...r,
          enabled: r.available && (o?.enabled ?? true),
          threshold: effectiveThreshold(r, o?.threshold),
          changedAt: o?.updatedAt.toISOString() ?? null,
          open: openByKey.get(r.key) ?? 0,
        };
      }),
    };
  }

  async updateRule(
    key: string,
    dto: { enabled?: boolean; threshold?: number | null },
    adminId: string,
  ) {
    const rule = ruleDef(key);
    if (!rule) throw new NotFoundException('لا توجد قاعدة بهذا الاسم');
    if (!rule.available)
      throw new BadRequestException(rule.unavailableReason ?? 'غير متاحة بعد');
    if (dto.threshold !== undefined && dto.threshold !== null) {
      if (rule.minThreshold === null || rule.maxThreshold === null)
        throw new BadRequestException('هذه القاعدة بلا حد');
      if (
        dto.threshold < rule.minThreshold ||
        dto.threshold > rule.maxThreshold
      )
        throw new BadRequestException(
          `الحد بين ${rule.minThreshold} و${rule.maxThreshold}`,
        );
    }
    const before = await this.prisma.adminAlertRule.findUnique({
      where: { key },
    });
    const after = await this.prisma.adminAlertRule.upsert({
      where: { key },
      create: {
        key,
        enabled: dto.enabled ?? true,
        threshold: dto.threshold ?? null,
        updatedById: adminId,
      },
      update: {
        ...(dto.enabled !== undefined ? { enabled: dto.enabled } : {}),
        ...(dto.threshold !== undefined ? { threshold: dto.threshold } : {}),
        updatedById: adminId,
      },
    });
    await this.audit.log({
      actorAdminId: adminId,
      action: 'ADMIN_ALERT_RULE_CHANGED',
      targetType: 'ADMIN_ALERT_RULE',
      targetId: key,
      metadata: {
        before: {
          enabled: before?.enabled ?? true,
          threshold: effectiveThreshold(rule, before?.threshold),
        },
        after: {
          enabled: after.enabled,
          threshold: effectiveThreshold(rule, after.threshold),
        },
      },
    });
    return (await this.rules()).rules.find((r) => r.key === key);
  }

  async events(q: {
    state?: AlertEventState;
    ruleKey?: string;
    page?: number;
    limit?: number;
  }) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.AdminAlertEventWhereInput = {
      ...(q.state === 'open' ? { resolvedAt: null } : {}),
      ...(q.state === 'resolved' ? { resolvedAt: { not: null } } : {}),
      ...(q.ruleKey ? { ruleKey: q.ruleKey } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.adminAlertEvent.count({ where }),
      this.prisma.adminAlertEvent.findMany({
        where,
        orderBy: [{ firedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    const ackIds = [
      ...new Set(rows.flatMap((r) => (r.ackById ? [r.ackById] : []))),
    ];
    const names = new Map(
      (
        await this.prisma.user.findMany({
          where: { id: { in: ackIds } },
          select: { id: true, name: true },
        })
      ).map((u) => [u.id, u.name]),
    );
    return {
      data: rows.map((r) => ({
        id: r.id,
        ruleKey: r.ruleKey,
        title: ruleDef(r.ruleKey)?.title ?? r.ruleKey,
        subject: r.subject,
        summary: eventLine(r),
        value: r.value,
        firedAt: r.firedAt.toISOString(),
        lastSeenAt: r.lastSeenAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
        notifiedAt: r.notifiedAt?.toISOString() ?? null,
        ackAt: r.ackAt?.toISOString() ?? null,
        ackBy: r.ackById
          ? { id: r.ackById, name: names.get(r.ackById) ?? null }
          : null,
      })),
      meta: {
        total,
        currentPage: page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /** «اطلعت عليه»: someone is on it. The event stays open until it clears. */
  async acknowledge(id: string, adminId: string) {
    const event = await this.prisma.adminAlertEvent.findUnique({
      where: { id },
    });
    if (!event) throw new NotFoundException('التنبيه غير موجود');
    const now = new Date();
    // Only the first of two admins acknowledging at once wins
    const { count } = await this.prisma.adminAlertEvent.updateMany({
      where: { id, ackAt: null },
      data: { ackAt: now, ackById: adminId },
    });
    if (count === 0) throw new ConflictException('تم الاطلاع عليه من قبل');
    await this.audit.log({
      actorAdminId: adminId,
      action: 'ADMIN_ALERT_ACKNOWLEDGED',
      targetType: 'ADMIN_ALERT_EVENT',
      targetId: id,
      metadata: { ruleKey: event.ruleKey, subject: event.subject },
    });
    return { id, ackAt: now.toISOString() };
  }
}
