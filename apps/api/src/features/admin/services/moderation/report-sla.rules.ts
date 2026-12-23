import { Prisma, ReportStatus } from '@prisma/client';

// Apple Guideline 1.2: a report is acted on within 24 hours (calendar time)
export const REPORT_SLA_HOURS = 24;
// Still unassigned this long: the reports team is emailed
export const REPORT_WARN_HOURS = 12;
// Still open this long: the Owners are emailed
export const REPORT_ESCALATE_HOURS = 20;

// One admin flag: shows the SLA on «البلاغات» for the admins it's on for,
// and sends the SLA emails to the admins it's on for (OFF: nobody)
export const REPORT_SLA_FLAG = 'admin-v2-trust';

const HOUR = 3600_000;

/**
 * Where an open report stands against the 24 hours, or how a closed one
 * did:
 * - open: `ok` (< 12 h), `warning` (12–20 h), `late` (20–24 h), `overdue`
 * - closed (resolved or dismissed): `met` (≤ 24 h) or `missed`
 */
export type ReportSlaState =
  'ok' | 'warning' | 'late' | 'overdue' | 'met' | 'missed';

export interface ReportSla {
  dueAt: string;
  // Open: hours since it was made; closed: hours it took
  hours: number;
  state: ReportSlaState;
}

export function reportSla(
  report: {
    status: `${ReportStatus}`;
    createdAt: Date;
    resolvedAt: Date | null;
  },
  now = new Date(),
): ReportSla {
  const dueAt = new Date(report.createdAt.getTime() + REPORT_SLA_HOURS * HOUR);
  const open = report.status === ReportStatus.PENDING;
  // A closed report without resolvedAt (older rows): measured to now, so it
  // can only look slower, never faster
  const end = open ? now : (report.resolvedAt ?? now);
  const hours =
    Math.round(((end.getTime() - report.createdAt.getTime()) / HOUR) * 10) / 10;
  let state: ReportSlaState;
  if (!open) state = hours <= REPORT_SLA_HOURS ? 'met' : 'missed';
  else if (hours >= REPORT_SLA_HOURS) state = 'overdue';
  else if (hours >= REPORT_ESCALATE_HOURS) state = 'late';
  else if (hours >= REPORT_WARN_HOURS) state = 'warning';
  else state = 'ok';
  return { dueAt: dueAt.toISOString(), hours, state };
}

// Saved queue views on «البلاغات»: each is an open-reports filter
export const REPORT_VIEWS = [
  'ALL',
  'URGENT',
  'UNASSIGNED',
  'OLDER_12H',
  'OVERDUE',
] as const;
export type ReportView = (typeof REPORT_VIEWS)[number];

export function reportViewWhere(
  view: ReportView,
  now = new Date(),
): Prisma.ReportWhereInput {
  const before = (hours: number) => new Date(now.getTime() - hours * HOUR);
  switch (view) {
    case 'URGENT':
      return { status: ReportStatus.PENDING, priority: 'URGENT' };
    case 'UNASSIGNED':
      return { status: ReportStatus.PENDING, assignedAdminId: null };
    case 'OLDER_12H':
      return {
        status: ReportStatus.PENDING,
        createdAt: { lte: before(REPORT_WARN_HOURS) },
      };
    case 'OVERDUE':
      return {
        status: ReportStatus.PENDING,
        createdAt: { lte: before(REPORT_SLA_HOURS) },
      };
    default:
      return {};
  }
}
