import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';
import { percentChange } from '../../services/dashboard/dashboard-metrics.rules';
import {
  REPORT_ESCALATE_HOURS,
  REPORT_SLA_HOURS,
  REPORT_WARN_HOURS,
} from '../../services/moderation/report-sla.rules';

export const TRUST_MAX_DAYS = 92;
const TRUST_DEFAULT_DAYS = 30;

export const REPORT_KINDS = [
  'user',
  'property',
  'review',
  'story',
  'reel',
  'reel_comment',
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

interface Period<T> {
  current: T;
  previous: T;
}

export interface AdminTrustResponse {
  from: string;
  to: string;
  previousFrom: string;
  previousTo: string;
  timezone: 'Asia/Kuwait';
  slaHours: number;
  reports: {
    created: Period<number> & { changePct: number | null };
    // Resolved or dismissed in the range (by resolvedAt)
    closed: Period<number>;
    // Of those: median hours from report to close, and the share ≤ 24 h
    medianHoursToClose: Period<number | null>;
    withinSla: Period<number | null>;
    // Reports made in the range, by what was reported
    byKind: Record<ReportKind, number>;
    // Open right now
    open: {
      total: number;
      unassigned: number;
      // < 12 h, 12–20 h, 20–24 h, past 24 h
      byAge: {
        under12: number;
        from12: number;
        from20: number;
        over24: number;
      };
      oldestHours: number | null;
    };
  };
  verifications: {
    company: {
      submitted: Period<number>;
      // Reviewed in the range (approved or changes asked)
      reviewed: Period<number>;
      medianHoursToReview: Period<number | null>;
      pending: number;
      oldestPendingHours: number | null;
    };
    // Office identity data has no review time: only the waiting queue
    office: { pending: number; oldestPendingHours: number | null };
  };
}

const round1 = (v: number | null | undefined) =>
  v === null || v === undefined || Number.isNaN(v)
    ? null
    : Math.round(v * 10) / 10;

/**
 * «الثقة» numbers for «البلاغات» and «التوثيق» (super-admin plan P1-4):
 * how fast reports are closed against the 24-hour promise, what is open
 * now by age, and how long verification requests wait. Read only.
 */
@Injectable()
export class AdminTrustService {
  constructor(private readonly prisma: PrismaService) {}

  resolveRange(query: { from?: string; to?: string }, now = new Date()) {
    const today = kuwaitDay(now);
    if (query.from && !isDay(query.from))
      throw new BadRequestException('from: تاريخ غير صحيح');
    if (query.to && !isDay(query.to))
      throw new BadRequestException('to: تاريخ غير صحيح');
    const to = query.to && query.to < today ? query.to : today;
    const from = query.from ?? addDays(to, -(TRUST_DEFAULT_DAYS - 1));
    if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
    const length = daysBetween(from, to) + 1;
    if (length > TRUST_MAX_DAYS)
      throw new BadRequestException(
        `أقصى مدة ${TRUST_MAX_DAYS} يوماً في الطلب الواحد`,
      );
    return {
      from,
      to,
      previousFrom: addDays(from, -length),
      previousTo: addDays(from, -1),
    };
  }

  async trust(
    query: { from?: string; to?: string },
    now = new Date(),
  ): Promise<AdminTrustResponse> {
    const range = this.resolveRange(query, now);
    const { from, to, previousFrom } = range;

    const kw = (col: string) =>
      Prisma.raw(`((${col} + interval '3 hours')::date)`);
    const inBoth = (col: string) =>
      Prisma.sql`${kw(col)} BETWEEN ${previousFrom}::date AND ${to}::date`;
    const isCurrent = (col: string) => Prisma.sql`${kw(col)} >= ${from}::date`;

    // Columns hold UTC wall time (timestamp without time zone)
    const nowUtc = Prisma.sql`(${now.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;

    const r = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;

      const created = await tx.$queryRaw<
        { cur: boolean; kind: ReportKind; n: bigint }[]
      >`
        SELECT ${isCurrent('"createdAt"')} AS cur,
          CASE
            WHEN "targetReelCommentId" IS NOT NULL OR "targetReelCommentSnapshot" IS NOT NULL THEN 'reel_comment'
            WHEN "targetReelId" IS NOT NULL OR "targetReelSnapshot" IS NOT NULL THEN 'reel'
            WHEN "targetStoryId" IS NOT NULL OR "targetStorySnapshot" IS NOT NULL THEN 'story'
            WHEN "targetReviewId" IS NOT NULL OR "targetReviewSnapshot" IS NOT NULL THEN 'review'
            WHEN "targetType" = 'PROPERTY' THEN 'property'
            ELSE 'user'
          END AS kind,
          count(*) AS n
        FROM "Report"
        WHERE ${inBoth('"createdAt"')}
        GROUP BY 1, 2`;

      const closed = await tx.$queryRaw<
        { cur: boolean; n: bigint; median: number | null; within: bigint }[]
      >`
        SELECT ${isCurrent('"resolvedAt"')} AS cur,
          count(*) AS n,
          percentile_cont(0.5) WITHIN GROUP (
            ORDER BY EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600.0
          ) AS median,
          count(*) FILTER (
            WHERE "resolvedAt" - "createdAt" <= make_interval(hours => ${REPORT_SLA_HOURS}::int)
          ) AS within
        FROM "Report"
        WHERE "status" <> 'PENDING' AND "resolvedAt" IS NOT NULL
          AND ${inBoth('"resolvedAt"')}
        GROUP BY 1`;

      const open = await tx.$queryRaw<
        {
          total: bigint;
          unassigned: bigint;
          under12: bigint;
          from12: bigint;
          from20: bigint;
          over24: bigint;
          oldest: number | null;
        }[]
      >`
        SELECT count(*) AS total,
          count(*) FILTER (WHERE "assignedAdminId" IS NULL) AS unassigned,
          count(*) FILTER (WHERE age < ${REPORT_WARN_HOURS}) AS under12,
          count(*) FILTER (WHERE age >= ${REPORT_WARN_HOURS} AND age < ${REPORT_ESCALATE_HOURS}) AS from12,
          count(*) FILTER (WHERE age >= ${REPORT_ESCALATE_HOURS} AND age < ${REPORT_SLA_HOURS}) AS from20,
          count(*) FILTER (WHERE age >= ${REPORT_SLA_HOURS}) AS over24,
          max(age) AS oldest
        FROM (
          SELECT "assignedAdminId",
            EXTRACT(EPOCH FROM (${nowUtc} - "createdAt")) / 3600.0 AS age
          FROM "Report" WHERE "status" = 'PENDING'
        ) x`;

      const companySubmitted = await tx.$queryRaw<
        { cur: boolean; n: bigint }[]
      >`
        SELECT ${isCurrent('"submittedAt"')} AS cur, count(*) AS n
        FROM "CompanyVerificationRequest"
        WHERE ${inBoth('"submittedAt"')}
        GROUP BY 1`;
      const companyReviewed = await tx.$queryRaw<
        { cur: boolean; n: bigint; median: number | null }[]
      >`
        SELECT ${isCurrent('"reviewedAt"')} AS cur, count(*) AS n,
          percentile_cont(0.5) WITHIN GROUP (
            ORDER BY EXTRACT(EPOCH FROM ("reviewedAt" - "submittedAt")) / 3600.0
          ) AS median
        FROM "CompanyVerificationRequest"
        WHERE "reviewedAt" IS NOT NULL AND ${inBoth('"reviewedAt"')}
        GROUP BY 1`;
      const companyPending = await tx.$queryRaw<
        { n: bigint; oldest: number | null }[]
      >`
        SELECT count(*) AS n,
          max(EXTRACT(EPOCH FROM (${nowUtc} - "submittedAt")) / 3600.0) AS oldest
        FROM "CompanyVerificationRequest" WHERE "status" = 'PENDING'`;
      const officePending = await tx.$queryRaw<
        { n: bigint; oldest: number | null }[]
      >`
        SELECT count(*) AS n,
          max(EXTRACT(EPOCH FROM (${nowUtc} - "createdAt")) / 3600.0) AS oldest
        FROM "OfficeIdentityData" WHERE "status" = 'PENDING'`;
      return {
        created,
        closed,
        open: open[0],
        companySubmitted,
        companyReviewed,
        companyPending: companyPending[0],
        officePending: officePending[0],
      };
    });

    const byKind = Object.fromEntries(
      REPORT_KINDS.map((k) => [k, 0]),
    ) as Record<ReportKind, number>;
    let createdCur = 0;
    let createdPrev = 0;
    for (const row of r.created) {
      const n = Number(row.n);
      if (row.cur) {
        createdCur += n;
        byKind[row.kind] += n;
      } else createdPrev += n;
    }
    const pick = <T extends { cur: boolean }>(rows: T[], cur: boolean) =>
      rows.find((x) => x.cur === cur);
    const closedPeriod = (cur: boolean) => {
      const row = pick(r.closed, cur);
      const n = Number(row?.n ?? 0);
      return {
        n,
        median: round1(row?.median),
        within:
          n > 0
            ? Math.round((Number(row?.within ?? 0) / n) * 1000) / 1000
            : null,
      };
    };
    const cc = closedPeriod(true);
    const cp = closedPeriod(false);
    const count = (rows: { cur: boolean; n: bigint }[], cur: boolean) =>
      Number(pick(rows, cur)?.n ?? 0);
    const reviewed = (cur: boolean) => pick(r.companyReviewed, cur);

    return {
      ...range,
      timezone: 'Asia/Kuwait',
      slaHours: REPORT_SLA_HOURS,
      reports: {
        created: {
          current: createdCur,
          previous: createdPrev,
          changePct: percentChange(createdCur, createdPrev),
        },
        closed: { current: cc.n, previous: cp.n },
        medianHoursToClose: { current: cc.median, previous: cp.median },
        withinSla: { current: cc.within, previous: cp.within },
        byKind,
        open: {
          total: Number(r.open?.total ?? 0),
          unassigned: Number(r.open?.unassigned ?? 0),
          byAge: {
            under12: Number(r.open?.under12 ?? 0),
            from12: Number(r.open?.from12 ?? 0),
            from20: Number(r.open?.from20 ?? 0),
            over24: Number(r.open?.over24 ?? 0),
          },
          oldestHours: round1(r.open?.oldest),
        },
      },
      verifications: {
        company: {
          submitted: {
            current: count(r.companySubmitted, true),
            previous: count(r.companySubmitted, false),
          },
          reviewed: {
            current: Number(reviewed(true)?.n ?? 0),
            previous: Number(reviewed(false)?.n ?? 0),
          },
          medianHoursToReview: {
            current: round1(reviewed(true)?.median),
            previous: round1(reviewed(false)?.median),
          },
          pending: Number(r.companyPending?.n ?? 0),
          oldestPendingHours: round1(r.companyPending?.oldest),
        },
        office: {
          pending: Number(r.officePending?.n ?? 0),
          oldestPendingHours: round1(r.officePending?.oldest),
        },
      },
    };
  }
}
