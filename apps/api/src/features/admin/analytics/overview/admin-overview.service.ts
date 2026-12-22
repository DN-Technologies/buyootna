import { BadRequestException, Injectable } from '@nestjs/common';
import {
  ReportStatus,
  VerificationStatus,
  ApprovalStatus,
} from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';
import {
  internalAccountsWhere,
  percentChange,
  roundKwd,
} from '../../services/dashboard/dashboard-metrics.rules';
import {
  METRIC,
  REVENUE_PRODUCTS,
  RevenueProduct,
  mean,
  trailingMean,
  weekStartOf,
} from './overview-metrics';

export const OVERVIEW_MAX_DAYS = 92;
const DEFAULT_DAYS = 28;
const LIFECYCLE_WEEKS = 8;
const REVENUE_MONTHS = 12;
// A report waiting longer than this needs attention (plan P1-4: 12 h)
const REPORT_ATTENTION_HOURS = 12;

export type KpiKey =
  | 'dau'
  | 'mau'
  | 'newAccounts'
  | 'listingsLive'
  | 'conversationsStarted'
  | 'revenue';

export interface OverviewKpi {
  key: KpiKey;
  // null: no rollup for that period yet (not zero)
  value: number | null;
  previous: number | null;
  // % against `previous`; null when there is no honest one (0 or missing)
  changePct: number | null;
  // What `value` is over the range
  aggregate: 'mean' | 'last' | 'sum';
  unit: 'accounts' | 'ads' | 'chats' | 'kwd';
}

export interface AttentionItem {
  key:
    | 'verifications.pending'
    | 'reports.waiting12h'
    | 'jobs.failed'
    | 'payments.failedToday'
    | 'alerts.open';
  // null when it can't be counted yet
  count: number | null;
  href: string | null;
  // Why it's not counted yet (the plan item that adds it)
  pendingOn?: 'P1-6' | 'P2-2' | 'P2-6';
}

export interface LifecycleWeek {
  weekStart: string;
  new: number;
  returning: number;
  resurrecting: number;
  // Active the week before, not this one (shown below zero)
  dormant: number;
  // The week (or the one before) starts before ActivityDay history
  complete: boolean;
}

export interface AdminOverviewResponse {
  from: string;
  to: string;
  compareFrom: string | null;
  compareTo: string | null;
  timezone: 'Asia/Kuwait';
  weekStartsOn: 'SATURDAY';
  generatedAt: string;
  rollup: {
    // Newest day with a rollup, and the days of the range without one
    lastDay: string | null;
    missingDays: string[];
    activityHistoryStartsOn: string | null;
  };
  excludedAccounts: number;
  attention: AttentionItem[];
  kpis: OverviewKpi[];
  activeUsers: {
    days: string[];
    dau: (number | null)[];
    dau7: (number | null)[];
  };
  revenueByProduct: {
    month: string;
    total: number;
    byProduct: Record<RevenueProduct, number>;
  }[];
  lifecycle: LifecycleWeek[];
}

type Series = Map<string, number>;

/**
 * «لوحة التحكم» v2 (super-admin plan F1, P1-1): attention strip, six KPI
 * cards with a compare period, active users with a 7-day mean, revenue by
 * product over 12 months, and weekly lifecycle. Reads MetricDaily (filled by
 * MetricRollupService) and ActivityDay; only the attention counts are live.
 */
@Injectable()
export class AdminOverviewService {
  constructor(private readonly prisma: PrismaService) {}

  resolveRange(
    query: { from?: string; to?: string; compare?: 'previous' | 'none' },
    now = new Date(),
  ) {
    const yesterday = addDays(kuwaitDay(now), -1);
    if (query.from && !isDay(query.from))
      throw new BadRequestException('from: تاريخ غير صحيح');
    if (query.to && !isDay(query.to))
      throw new BadRequestException('to: تاريخ غير صحيح');
    // Rollups cover complete days only
    const to = query.to && query.to < yesterday ? query.to : yesterday;
    const from = query.from ?? addDays(to, -(DEFAULT_DAYS - 1));
    if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
    const length = daysBetween(from, to) + 1;
    if (length > OVERVIEW_MAX_DAYS)
      throw new BadRequestException(
        `أقصى مدة ${OVERVIEW_MAX_DAYS} يوماً في الطلب الواحد`,
      );
    const compare = query.compare ?? 'previous';
    const compareTo = compare === 'previous' ? addDays(from, -1) : null;
    const compareFrom = compareTo ? addDays(compareTo, -(length - 1)) : null;
    return { from, to, compareFrom, compareTo };
  }

  async overview(
    query: { from?: string; to?: string; compare?: 'previous' | 'none' },
    now = new Date(),
  ): Promise<AdminOverviewResponse> {
    const { from, to, compareFrom, compareTo } = this.resolveRange(query, now);
    const readFrom = compareFrom ?? from;
    const monthsFrom = monthStart(to, REVENUE_MONTHS - 1);

    const internal = await this.prisma.user.findMany({
      where: internalAccountsWhere(),
      select: { id: true },
    });
    const internalIds = internal.map((u) => u.id);

    const [rows, revenueMonths, attention, lifecycleData] = await Promise.all([
      this.prisma.metricDaily.findMany({
        where: {
          metric: { in: Object.values(METRIC) },
          day: { gte: asDate(readFrom), lte: asDate(to) },
          // The live-ads snapshot also has rows split by type and
          // governorate; the cards read only its total
          OR: [{ metric: { not: METRIC.listingsLive } }, { dimKey: '' }],
        },
        select: { metric: true, day: true, dimValue: true, value: true },
      }),
      this.prisma.$queryRaw<
        { month: string; product: string; value: number }[]
      >`
        SELECT to_char(date_trunc('month', "day"), 'YYYY-MM') AS "month", "dimValue" AS "product",
          SUM("value")::float8 AS "value"
        FROM "MetricDaily"
        WHERE "metric" = ${METRIC.revenue} AND "day" BETWEEN ${monthsFrom}::date AND ${to}::date
        GROUP BY 1, 2`,
      this.attention(now),
      this.lifecycle(to, internalIds),
    ]);

    // metric -> day -> value (dimensions summed)
    const series = new Map<string, Series>();
    for (const r of rows) {
      const day = r.day.toISOString().slice(0, 10);
      const s = series.get(r.metric) ?? new Map<string, number>();
      s.set(day, (s.get(day) ?? 0) + r.value);
      series.set(r.metric, s);
    }
    const days = dayList(from, to);
    const compareDays =
      compareFrom && compareTo ? dayList(compareFrom, compareTo) : [];
    const rolled = series.get(METRIC.accountsNew) ?? new Map<string, number>();

    const kpis: OverviewKpi[] = [
      kpi('dau', 'mean', 'accounts', series.get(METRIC.dau), days, compareDays),
      kpi('mau', 'last', 'accounts', series.get(METRIC.mau), days, compareDays),
      kpi(
        'newAccounts',
        'sum',
        'accounts',
        series.get(METRIC.accountsNew),
        days,
        compareDays,
      ),
      kpi(
        'listingsLive',
        'last',
        'ads',
        series.get(METRIC.listingsLive),
        days,
        compareDays,
      ),
      kpi(
        'conversationsStarted',
        'sum',
        'chats',
        series.get(METRIC.conversationsStarted),
        days,
        compareDays,
      ),
      kpi(
        'revenue',
        'sum',
        'kwd',
        series.get(METRIC.revenue),
        days,
        compareDays,
      ),
    ];

    const dau = days.map((d) => series.get(METRIC.dau)?.get(d) ?? null);
    const byMonth = new Map<string, Record<RevenueProduct, number>>();
    for (const r of revenueMonths) {
      const entry = byMonth.get(r.month) ?? emptyProducts();
      const product = (REVENUE_PRODUCTS as readonly string[]).includes(
        r.product,
      )
        ? (r.product as RevenueProduct)
        : 'other';
      entry[product] = roundKwd(entry[product] + Number(r.value));
      byMonth.set(r.month, entry);
    }
    const revenueByProduct = Array.from({ length: REVENUE_MONTHS }, (_, i) => {
      const month = monthStart(to, REVENUE_MONTHS - 1 - i).slice(0, 7);
      const byProduct = byMonth.get(month) ?? emptyProducts();
      return {
        month,
        byProduct,
        total: roundKwd(
          REVENUE_PRODUCTS.reduce((sum, p) => sum + byProduct[p], 0),
        ),
      };
    });

    const rolledDays = [...rolled.keys()].sort();
    return {
      from,
      to,
      compareFrom,
      compareTo,
      timezone: 'Asia/Kuwait',
      weekStartsOn: 'SATURDAY',
      generatedAt: now.toISOString(),
      rollup: {
        lastDay:
          (await this.lastRollupDay()) ??
          rolledDays[rolledDays.length - 1] ??
          null,
        missingDays: days.filter((d) => !rolled.has(d)),
        activityHistoryStartsOn: lifecycleData.historyStartsOn,
      },
      excludedAccounts: internalIds.length,
      attention,
      kpis,
      activeUsers: { days, dau, dau7: trailingMean(dau) },
      revenueByProduct,
      lifecycle: lifecycleData.weeks,
    };
  }

  private async lastRollupDay(): Promise<string | null> {
    const last = await this.prisma.metricDaily.findFirst({
      where: { metric: METRIC.accountsNew },
      orderBy: { day: 'desc' },
      select: { day: true },
    });
    return last ? last.day.toISOString().slice(0, 10) : null;
  }

  /** «يحتاج انتباهك»: work queues now; the rest once their data exists. */
  private async attention(now: Date): Promise<AttentionItem[]> {
    const [companies, offices, reports] = await Promise.all([
      this.prisma.companyVerificationRequest.count({
        where: { status: VerificationStatus.PENDING },
      }),
      this.prisma.officeIdentityData.count({
        where: { status: ApprovalStatus.PENDING },
      }),
      this.prisma.report.count({
        where: {
          status: ReportStatus.PENDING,
          createdAt: {
            lt: new Date(now.getTime() - REPORT_ATTENTION_HOURS * 3600_000),
          },
        },
      }),
    ]);
    return [
      {
        key: 'verifications.pending',
        count: companies + offices,
        href: '/verifications',
      },
      { key: 'reports.waiting12h', count: reports, href: '/reports' },
      { key: 'jobs.failed', count: null, href: null, pendingOn: 'P1-6' },
      {
        key: 'payments.failedToday',
        count: null,
        href: null,
        pendingOn: 'P2-2',
      },
      { key: 'alerts.open', count: null, href: null, pendingOn: 'P2-6' },
    ];
  }

  /**
   * New / returning / resurrecting / dormant accounts per Kuwait week
   * (Saturday start), the 8 weeks up to the one `to` falls in. New: the
   * account was created that week; returning: active this week and the one
   * before; resurrecting: active this week, not the one before, created
   * earlier; dormant: active the week before, not this one.
   */
  private async lifecycle(to: string, internalIds: string[]) {
    const lastWeek = weekStartOf(to);
    const firstWeek = addDays(lastWeek, -7 * (LIFECYCLE_WEEKS - 1));
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;
      const first = await tx.$queryRaw<{ day: string | null }[]>`
        SELECT to_char(min("day"), 'YYYY-MM-DD') AS "day" FROM "ActivityDay"`;
      const historyStartsOn = first[0]?.day ?? null;
      const rows = await tx.$queryRaw<
        {
          wk: string;
          new: bigint;
          returning: bigint;
          resurrecting: bigint;
          dormant: bigint;
        }[]
      >`
        WITH w AS (
          SELECT DISTINCT a."userId",
            (a."day" - ((EXTRACT(DOW FROM a."day")::int + 1) % 7))::date AS wk
          FROM "ActivityDay" a
          WHERE a."day" BETWEEN (${firstWeek}::date - 7) AND (${lastWeek}::date + 6)
            AND a."userId" <> ALL(${internalIds}::text[])
        ),
        pairs AS (
          SELECT COALESCE(c.wk, p.wk + 7) AS wk, c."userId" AS cu, p."userId" AS pu,
                 COALESCE(c."userId", p."userId") AS uid
          FROM w c FULL JOIN w p ON p."userId" = c."userId" AND p.wk = c.wk - 7
        )
        SELECT to_char(pr.wk, 'YYYY-MM-DD') AS wk,
          count(*) FILTER (WHERE pr.cu IS NOT NULL AND (u."createdAt" + interval '3 hours')::date >= pr.wk) AS "new",
          count(*) FILTER (WHERE pr.cu IS NOT NULL AND pr.pu IS NOT NULL AND (u."createdAt" + interval '3 hours')::date < pr.wk) AS "returning",
          count(*) FILTER (WHERE pr.cu IS NOT NULL AND pr.pu IS NULL AND (u."createdAt" + interval '3 hours')::date < pr.wk) AS "resurrecting",
          count(*) FILTER (WHERE pr.cu IS NULL) AS "dormant"
        FROM pairs pr JOIN "User" u ON u."id" = pr.uid
        WHERE pr.wk BETWEEN ${firstWeek}::date AND ${lastWeek}::date
        GROUP BY pr.wk`;
      const byWeek = new Map(rows.map((r) => [r.wk, r]));
      const weeks: LifecycleWeek[] = Array.from(
        { length: LIFECYCLE_WEEKS },
        (_, i) => {
          const weekStart = addDays(firstWeek, 7 * i);
          const r = byWeek.get(weekStart);
          return {
            weekStart,
            new: Number(r?.new ?? 0),
            returning: Number(r?.returning ?? 0),
            resurrecting: Number(r?.resurrecting ?? 0),
            dormant: Number(r?.dormant ?? 0),
            // The week before must be covered too, or «resurrecting» and
            // «dormant» are guesses
            complete:
              !!historyStartsOn && addDays(weekStart, -7) >= historyStartsOn,
          };
        },
      );
      return { historyStartsOn, weeks };
    });
  }
}

function asDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function dayList(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** The 1st of the month `monthsAgo` before `day`'s month (YYYY-MM-DD). */
function monthStart(day: string, monthsAgo: number): string {
  const d = new Date(`${day.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - monthsAgo);
  return d.toISOString().slice(0, 10);
}

function emptyProducts(): Record<RevenueProduct, number> {
  return { plan: 0, feature: 0, company: 0, other: 0 };
}

/** One card: its value over the range and over the compare range. */
export function kpi(
  key: KpiKey,
  aggregate: OverviewKpi['aggregate'],
  unit: OverviewKpi['unit'],
  series: Series | undefined,
  days: string[],
  compareDays: string[],
): OverviewKpi {
  const over = (list: string[]): number | null => {
    const values = list
      .map((d) => series?.get(d))
      .filter((v): v is number => v !== undefined);
    if (values.length === 0) return null;
    if (aggregate === 'mean') return mean(values);
    if (aggregate === 'last') {
      for (let i = list.length - 1; i >= 0; i--) {
        const v = series?.get(list[i]);
        if (v !== undefined) return v;
      }
      return null;
    }
    const total = values.reduce((a, b) => a + b, 0);
    return unit === 'kwd' ? roundKwd(total) : total;
  };
  const value = over(days);
  const previous = compareDays.length ? over(compareDays) : null;
  return {
    key,
    value,
    previous,
    changePct:
      value !== null && previous !== null
        ? percentChange(value, previous)
        : null,
    aggregate,
    unit,
  };
}
