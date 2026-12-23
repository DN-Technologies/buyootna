import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma, ReportStatus } from '@prisma/client';
import { MailService } from '../../../core/mail/mail.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { OWNER_ROLE_KEY } from '../access/admin-permissions';
import { internalAccountsWhere } from '../services/dashboard/dashboard-metrics.rules';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import {
  ALERTS_FLAG,
  ALERT_RULES,
  AlertRuleDef,
  AlertRuleKey,
  ERRORS_5XX_MIN_REQUESTS,
  ERRORS_5XX_WINDOW_MINUTES,
  Firing,
  effectiveThreshold,
  isDue,
  reconcile,
} from './alert-rules';
import { alertsEmail } from './alerts-email';

const HOUR = 3600_000;
// Resolved events are deleted after this many days
export const ALERT_EVENT_RETENTION_DAYS = 180;

const utc = (d: Date) =>
  Prisma.sql`(${d.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;

export interface EvaluationSummary {
  skipped: boolean;
  checked: string[];
  fired: number;
  resolved: number;
  emailed: number;
}

/**
 * alerts-evaluate (super-admin plan P2-6), every 5 minutes: each rule that
 * is on and due looks at the data, new problems open an event, cleared ones
 * close it, and the Owners get one email listing the new events.
 *
 * Behind admin-v2-alerts: while no admin has the flag, it reads nothing and
 * writes nothing. Owners without the flag are not emailed; their events
 * wait (notifiedAt null) and go in the next email.
 */
@Injectable()
export class AdminAlertsEvaluatorService {
  private readonly logger = new Logger(AdminAlertsEvaluatorService.name);
  private running: Promise<EvaluationSummary> | null = null;
  private readonly lastChecked = new Map<AlertRuleKey, Date>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly flags: FeatureFlagsService,
    private readonly audit: AdminAuditLogService,
  ) {}

  @Cron('*/5 * * * *', { name: 'alerts-evaluate' })
  async scheduled(): Promise<number> {
    const s = await this.run();
    return s.fired + s.resolved;
  }

  // 04:40 Kuwait, after the other clean-ups
  @Cron('40 4 * * *', { name: 'alerts-prune', timeZone: 'Asia/Kuwait' })
  async prune(now = new Date()): Promise<number> {
    const { count } = await this.prisma.adminAlertEvent.deleteMany({
      where: {
        resolvedAt: {
          not: null,
          lt: new Date(now.getTime() - ALERT_EVENT_RETENTION_DAYS * 24 * HOUR),
        },
      },
    });
    return count;
  }

  /** One run at a time; a second call waits for the first. */
  run(now = new Date()): Promise<EvaluationSummary> {
    if (!this.running)
      this.running = this.evaluate(now).finally(() => {
        this.running = null;
      });
    return this.running;
  }

  private async evaluate(now: Date): Promise<EvaluationSummary> {
    const summary: EvaluationSummary = {
      skipped: false,
      checked: [],
      fired: 0,
      resolved: 0,
      emailed: 0,
    };
    const admins = await this.adminsWithFlag();
    if (admins.length === 0) return { ...summary, skipped: true };

    const overrides = new Map(
      (await this.prisma.adminAlertRule.findMany()).map((r) => [r.key, r]),
    );
    const results = new Map<string, Firing[] | null>();
    for (const rule of ALERT_RULES) {
      if (!rule.available) continue;
      const o = overrides.get(rule.key);
      if (o && !o.enabled) {
        // Off: whatever it had open is closed
        results.set(rule.key, []);
        continue;
      }
      if (!isDue(rule, now, this.lastChecked.get(rule.key))) {
        results.set(rule.key, null);
        continue;
      }
      try {
        results.set(
          rule.key,
          await this.check(rule, effectiveThreshold(rule, o?.threshold), now),
        );
        this.lastChecked.set(rule.key, now);
        summary.checked.push(rule.key);
      } catch (error) {
        // Not checked: its open events stay open
        this.logger.warn(`alert rule ${rule.key} failed: ${String(error)}`);
        results.set(rule.key, null);
      }
    }

    const open = await this.prisma.adminAlertEvent.findMany({
      where: { resolvedAt: null },
      select: { id: true, ruleKey: true, subject: true },
    });
    const plan = reconcile(open, results);
    const json = (d: Record<string, unknown> | null) =>
      d === null ? Prisma.DbNull : (d as Prisma.InputJsonObject);
    await this.prisma.$transaction([
      ...plan.create.map((f) =>
        this.prisma.adminAlertEvent.create({
          data: {
            ruleKey: f.ruleKey,
            subject: f.subject,
            firedAt: now,
            lastSeenAt: now,
            value: f.value,
            detail: json(f.detail),
          },
        }),
      ),
      ...plan.update.map((u) =>
        this.prisma.adminAlertEvent.update({
          where: { id: u.id },
          data: {
            lastSeenAt: now,
            value: u.firing.value,
            detail: json(u.firing.detail),
          },
        }),
      ),
      this.prisma.adminAlertEvent.updateMany({
        where: { id: { in: plan.resolve } },
        data: { resolvedAt: now },
      }),
    ]);
    summary.fired = plan.create.length;
    summary.resolved = plan.resolve.length;
    summary.emailed = await this.notify(
      admins.filter((a) => a.isOwner && a.email).map((a) => a.email!),
      now,
    );
    return summary;
  }

  /** Emails every open event not sent yet; returns how many were sent. */
  private async notify(to: string[], now: Date): Promise<number> {
    if (to.length === 0) return 0;
    const pending = await this.prisma.adminAlertEvent.findMany({
      where: { resolvedAt: null, notifiedAt: null },
      orderBy: { firedAt: 'asc' },
    });
    if (pending.length === 0) return 0;
    const { subject, html } = alertsEmail(pending, now);
    const result = await this.mail.sendMail({ to, subject, html });
    if (!result.success) {
      this.logger.warn('alerts: email not sent, will retry');
      return 0;
    }
    await this.prisma.adminAlertEvent.updateMany({
      where: { id: { in: pending.map((e) => e.id) } },
      data: { notifiedAt: now },
    });
    return pending.length;
  }

  /** Active admins the flag is on for, and whether each is an Owner. */
  private async adminsWithFlag() {
    const users = await this.prisma.user.findMany({
      where: { isAdmin: true, isDisabled: false, isBlocked: false },
      select: {
        id: true,
        email: true,
        adminRoleAssignments: { select: { role: { select: { key: true } } } },
      },
    });
    const out: { id: string; email: string | null; isOwner: boolean }[] = [];
    for (const u of users) {
      if (await this.flags.isEnabled(ALERTS_FLAG, u.id))
        out.push({
          id: u.id,
          email: u.email,
          isOwner: u.adminRoleAssignments.some(
            (a) => a.role.key === OWNER_ROLE_KEY,
          ),
        });
    }
    return out;
  }

  private check(
    rule: AlertRuleDef,
    threshold: number | null,
    now: Date,
  ): Promise<Firing[]> {
    switch (rule.key) {
      case 'reports_overdue':
        return this.reportsOverdue(threshold ?? 20, now);
      case 'job_failed_twice':
        return this.jobsFailing(Math.round(threshold ?? 2), now);
      case 'errors_5xx':
        return this.errors5xx(threshold ?? 2, now);
      case 'signups_zero':
        return this.noSignups(threshold ?? 24, now);
      case 'audit_chain_break':
        return this.auditChain();
      default:
        return Promise.resolve([]);
    }
  }

  private async reportsOverdue(hours: number, now: Date): Promise<Firing[]> {
    const where = {
      status: ReportStatus.PENDING,
      createdAt: { lte: new Date(now.getTime() - hours * HOUR) },
    };
    const [count, oldest] = await Promise.all([
      this.prisma.report.count({ where }),
      this.prisma.report.findMany({
        where,
        orderBy: { createdAt: 'asc' },
        take: 5,
        select: { reportNumber: true, createdAt: true },
      }),
    ]);
    if (count === 0) return [];
    return [
      {
        subject: '',
        value: count,
        detail: {
          reports: oldest.map((r) => `RP-${r.reportNumber}`),
          oldestHours: Math.floor(
            (now.getTime() - oldest[0].createdAt.getTime()) / HOUR,
          ),
        },
      },
    ];
  }

  /** Jobs whose last `times` finished runs (last 7 days) all failed. */
  private async jobsFailing(times: number, now: Date): Promise<Firing[]> {
    const since = new Date(now.getTime() - 7 * 24 * HOUR);
    const rows = await this.prisma.$queryRaw<
      { job: string; lastError: string | null; lastAt: Date }[]
    >`
      SELECT job,
             (array_agg(error ORDER BY "startedAt" DESC))[1] AS "lastError",
             max("startedAt") AS "lastAt"
      FROM (
        SELECT job, status, error, "startedAt",
               row_number() OVER (PARTITION BY job ORDER BY "startedAt" DESC) AS rn
        FROM "JobRun"
        WHERE status <> 'RUNNING' AND "startedAt" >= ${utc(since)}
      ) t
      WHERE rn <= ${times}
      GROUP BY job
      HAVING count(*) = ${times} AND bool_and(status = 'FAILED')
      ORDER BY job`;
    return rows.map((r) => ({
      subject: r.job,
      value: times,
      detail: {
        lastError: r.lastError?.slice(0, 300) ?? null,
        lastAt: r.lastAt.toISOString(),
      },
    }));
  }

  /** 5xx share over the last complete minutes, all routes together. */
  private async errors5xx(percent: number, now: Date): Promise<Firing[]> {
    const end = new Date(Math.floor(now.getTime() / 60_000) * 60_000);
    const start = new Date(end.getTime() - ERRORS_5XX_WINDOW_MINUTES * 60_000);
    const agg = await this.prisma.requestMetricMinute.aggregate({
      where: { route: '', minute: { gte: start, lt: end } },
      _sum: { requests: true, errors5xx: true },
    });
    const requests = agg._sum.requests ?? 0;
    const errors = agg._sum.errors5xx ?? 0;
    if (requests < ERRORS_5XX_MIN_REQUESTS) return [];
    const share = (errors / requests) * 100;
    if (share <= percent) return [];
    return [
      {
        subject: '',
        value: Math.round(share * 10) / 10,
        detail: {
          requests,
          errors5xx: errors,
          minutes: ERRORS_5XX_WINDOW_MINUTES,
        },
      },
    ];
  }

  private async noSignups(hours: number, now: Date): Promise<Firing[]> {
    const since = new Date(now.getTime() - hours * HOUR);
    // Ids first, like the dashboard: NOT over nullable phone/email would
    // also drop every account without a phone or an email
    const internal = await this.prisma.user.findMany({
      where: internalAccountsWhere(),
      select: { id: true },
    });
    const notInternal: Prisma.UserWhereInput = {
      id: { notIn: internal.map((u) => u.id) },
    };
    const recent = await this.prisma.user.count({
      where: { createdAt: { gte: since }, ...notInternal },
    });
    if (recent > 0) return [];
    const last = await this.prisma.user.findFirst({
      where: notInternal,
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    return [
      {
        subject: '',
        value: 0,
        detail: { hours, lastSignupAt: last?.createdAt.toISOString() ?? null },
      },
    ];
  }

  private async auditChain(): Promise<Firing[]> {
    const status = await this.audit.verifyChain();
    if (status.ok) return [];
    return [
      {
        subject: '',
        value: null,
        detail: {
          firstBrokenSeq: status.firstBrokenSeq,
          problem: status.problem,
          checked: status.checked,
        },
      },
    ];
  }
}
