import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ReportStatus } from '@prisma/client';
import { MailService } from '../../../../core/mail/mail.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../../feature-flags/feature-flags.service';
import {
  REPORT_ESCALATE_HOURS,
  REPORT_SLA_FLAG,
  REPORT_SLA_HOURS,
  REPORT_WARN_HOURS,
} from './report-sla.rules';

// One email lists at most this many reports, then says how many more
export const SLA_DIGEST_LIMIT = 50;

const HOUR = 3600_000;

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ] ?? c,
  );

interface SlaReport {
  id: string;
  reportNumber: number;
  reason: string;
  createdAt: Date;
}

export type SlaStep = 'warn' | 'escalate';

/**
 * The report SLA emails (super-admin plan P1-4), every 15 minutes:
 * - a report still unassigned 12 hours after it was made: one email to the
 *   admins who can act on reports (role permission reports.resolve)
 * - a report still open at 20 hours: one email to the Owners
 * Each report is in at most one email of each kind (Report.slaWarnedAt /
 * slaEscalatedAt), and one run sends one digest per kind, never one email
 * per report. Only to admins the flag admin-v2-trust is on for: OFF, nobody
 * is emailed and nothing is marked, so turning it on later sends one
 * digest of what is open then.
 */
@Injectable()
export class ReportSlaService {
  private readonly logger = new Logger(ReportSlaService.name);
  private running: Promise<void> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly flags: FeatureFlagsService,
  ) {}

  @Cron('*/15 * * * *', { name: 'report-sla' })
  async scheduled(): Promise<void> {
    await this.run();
  }

  /** One run at a time; a second call waits for the first. */
  run(now = new Date()): Promise<void> {
    if (!this.running)
      this.running = this.check(now)
        .catch((error) =>
          this.logger.error(`report-sla failed: ${String(error)}`),
        )
        .finally(() => {
          this.running = null;
        });
    return this.running;
  }

  private async check(now: Date): Promise<void> {
    const before = (hours: number) => new Date(now.getTime() - hours * HOUR);
    const select = {
      id: true,
      reportNumber: true,
      reason: true,
      createdAt: true,
    } as const;

    const toWarn = await this.prisma.report.findMany({
      where: {
        status: ReportStatus.PENDING,
        assignedAdminId: null,
        slaWarnedAt: null,
        createdAt: { lte: before(REPORT_WARN_HOURS) },
      },
      select,
      orderBy: { createdAt: 'asc' },
    });
    if (toWarn.length > 0)
      await this.send('warn', toWarn, await this.reportsTeam(), now);

    const toEscalate = await this.prisma.report.findMany({
      where: {
        status: ReportStatus.PENDING,
        slaEscalatedAt: null,
        createdAt: { lte: before(REPORT_ESCALATE_HOURS) },
      },
      select,
      orderBy: { createdAt: 'asc' },
    });
    if (toEscalate.length > 0)
      await this.send('escalate', toEscalate, await this.owners(), now);
  }

  /** Active admins whose roles let them act on reports, with an email. */
  private async reportsTeam() {
    return this.admins({
      role: { permissions: { has: 'reports.resolve' } },
    });
  }

  private async owners() {
    return this.admins({ role: { key: 'owner' } });
  }

  private async admins(assignment: object) {
    const users = await this.prisma.user.findMany({
      where: {
        isAdmin: true,
        isDisabled: false,
        isBlocked: false,
        email: { not: null },
        adminRoleAssignments: { some: assignment },
      },
      select: { id: true, email: true },
    });
    const allowed: string[] = [];
    for (const u of users) {
      if (u.email && (await this.flags.isEnabled(REPORT_SLA_FLAG, u.id)))
        allowed.push(u.email);
    }
    return allowed;
  }

  private async send(
    step: SlaStep,
    reports: SlaReport[],
    to: string[],
    now: Date,
  ): Promise<void> {
    if (to.length === 0) return;
    const { subject, html } = slaEmail(step, reports, now);
    const result = await this.mail.sendMail({ to, subject, html });
    if (!result.success) {
      this.logger.warn(`report-sla ${step}: email not sent, will retry`);
      return;
    }
    await this.prisma.report.updateMany({
      where: { id: { in: reports.map((r) => r.id) } },
      data: step === 'warn' ? { slaWarnedAt: now } : { slaEscalatedAt: now },
    });
    this.logger.log(
      `report-sla ${step}: ${reports.length} report(s) to ${to.length} admin(s)`,
    );
  }
}

/** The digest: subject and an RTL body listing the reports, oldest first. */
export function slaEmail(
  step: SlaStep,
  reports: SlaReport[],
  now: Date,
): { subject: string; html: string } {
  const adminUrl =
    process.env.ADMIN_PANEL_URL ?? 'https://admin.buyootna.cloud';
  const shown = reports.slice(0, SLA_DIGEST_LIMIT);
  const more = reports.length - shown.length;
  const rows = shown
    .map((r) => {
      const hours = Math.floor((now.getTime() - r.createdAt.getTime()) / HOUR);
      const left = REPORT_SLA_HOURS - hours;
      return `<li><b>RP-${r.reportNumber}</b>: ${escapeHtml(r.reason)} — منذ ${hours} ساعة${
        left > 0 ? ` (بقي ${left} ساعة)` : ' (تجاوز 24 ساعة)'
      }</li>`;
    })
    .join('');
  const subject =
    step === 'warn'
      ? `بلاغات بلا مسؤول منذ ${REPORT_WARN_HOURS} ساعة: ${reports.length}`
      : `تنبيه للمالك: بلاغات مفتوحة منذ ${REPORT_ESCALATE_HOURS} ساعة: ${reports.length}`;
  const lead =
    step === 'warn'
      ? `هذه البلاغات لم يُسند أي منها إلى مشرف بعد ${REPORT_WARN_HOURS} ساعة من وصولها.`
      : `هذه البلاغات ما زالت مفتوحة بعد ${REPORT_ESCALATE_HOURS} ساعة، والوعد ${REPORT_SLA_HOURS} ساعة (إرشادات Apple 1.2).`;
  const view = step === 'warn' ? 'UNASSIGNED' : 'OLDER_12H';
  return {
    subject,
    html: `<div dir="rtl" style="font-family:sans-serif">
  <p>${lead}</p>
  <ul>${rows}</ul>
  ${more > 0 ? `<p>وبلاغات أخرى: ${more}.</p>` : ''}
  <p><a href="${adminUrl}/reports?view=${view}">فتح البلاغات في لوحة الإدارة</a></p>
</div>`,
  };
}
