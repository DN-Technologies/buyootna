import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  internalAccountsWhere,
  percentChange,
} from '../../services/dashboard/dashboard-metrics.rules';
import {
  PRODUCTS,
  Product,
  RevenueRange,
  kwd,
  monthsEnding,
  ratio,
  resolveRevenueRange,
} from './revenue-math';

const DAY_MS = 24 * 60 * 60 * 1000;
// «تنتهي خلال 30 يوماً»
const EXPIRING_DAYS = 30;
const PLAN_LIMIT = 30;
const CODE_LIMIT = 30;

interface Money {
  amount: number;
  count: number;
}

export interface AdminRevenueResponse extends RevenueRange {
  timezone: 'Asia/Kuwait';
  currency: 'KWD';
  excludeInternal: boolean;
  // PAID invoices by paidAt (Kuwait day) in the range
  kpis: {
    revenue: { current: number; previous: number; changePct: number | null };
    paidInvoices: { current: number; previous: number };
    payingAccounts: { current: number; previous: number };
    averageInvoice: { current: number | null; previous: number | null };
    discountGiven: { current: number; previous: number };
  };
  byProduct: Record<Product, Money>;
  byPlan: {
    planName: string;
    product: Product;
    amount: number;
    count: number;
  }[];
  // Last 12 Kuwait months to `to`, by product
  months: ({ month: string; total: number } & Record<Product, number>)[];
  discounts: {
    code: string;
    uses: number;
    discountGiven: number;
    revenue: number;
  }[];
  // Company trials that started in the range, and how many bought a plan
  trials: {
    current: { started: number; converted: number; rate: number | null };
    previous: { started: number; converted: number; rate: number | null };
    medianDaysToPaid: number | null;
  };
  // Right now
  subscriptions: {
    companyPaidActive: number;
    companyPaidExpiring30d: number;
    companyTrialsActive: number;
    adSlotsActive: number;
  };
  // Every invoice, never filtered: the same numbers as «الاشتراكات والفواتير»
  allTime: {
    revenuePaid: number;
    total: number;
    paid: number;
    pending: number;
    cancelled: number;
    unpaid: { pending: Money; overdue: Money };
  };
}

const PRODUCT_SQL = Prisma.sql`CASE
  WHEN i."companyPlanId" IS NOT NULL THEN 'COMPANY_PLAN'
  WHEN i."featurePackageId" IS NOT NULL THEN 'FEATURE_AD'
  ELSE 'AD_PLAN' END`;

const KW_DAY = (col: string) =>
  Prisma.raw(`((${col} + interval '3 hours')::date)`);

/**
 * «الإيرادات» (super-admin plan P1-5, F6). Revenue is the sum of PAID
 * invoices by the Kuwait day they were paid, in KWD. By default nothing is
 * left out, so the totals are the same as «الاشتراكات والفواتير» (/billing);
 * excludeInternal=true leaves out admin, App Store review and test accounts
 * (then the range numbers can be below /billing). Read only.
 */
@Injectable()
export class AdminRevenueService {
  constructor(private readonly prisma: PrismaService) {}

  async revenue(
    query: { from?: string; to?: string; excludeInternal?: boolean },
    now = new Date(),
  ): Promise<AdminRevenueResponse> {
    const range = resolveRevenueRange(query, now);
    const { from, to, previousFrom } = range;
    const excludeInternal = query.excludeInternal === true;

    const internalIds = excludeInternal
      ? (
          await this.prisma.user.findMany({
            where: internalAccountsWhere(),
            select: { id: true },
          })
        ).map((u) => u.id)
      : [];
    const real =
      internalIds.length > 0
        ? Prisma.sql`AND i."identityId" NOT IN (
            SELECT id FROM "Identity" WHERE "userId" = ANY(${internalIds}::text[]))`
        : Prisma.empty;
    const paidIn = (start: string, end: string) => Prisma.sql`
      i."status" = 'PAID' AND i."paidAt" IS NOT NULL
      AND ${KW_DAY('i."paidAt"')} BETWEEN ${start}::date AND ${end}::date ${real}`;
    const isCurrent = Prisma.sql`${KW_DAY('i."paidAt"')} >= ${from}::date`;
    const months = monthsEnding(to);
    const nowUtc = Prisma.sql`(${now.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
    const soonUtc = Prisma.sql`(${new Date(
      now.getTime() + EXPIRING_DAYS * DAY_MS,
    ).toISOString()}::timestamptz AT TIME ZONE 'UTC')`;

    const r = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;

      const periods = await tx.$queryRaw<
        {
          cur: boolean;
          amount: number;
          n: bigint;
          accounts: bigint;
          discount: number;
        }[]
      >`
        SELECT ${isCurrent} AS cur, sum(i."amount") AS amount, count(*) AS n,
          count(DISTINCT i."identityId") AS accounts,
          coalesce(sum(i."discountAmount"), 0) AS discount
        FROM "Invoice" i
        WHERE ${paidIn(previousFrom, to)}
        GROUP BY 1`;

      const byPlan = await tx.$queryRaw<
        { planName: string; product: Product; amount: number; n: bigint }[]
      >`
        SELECT i."planName" AS "planName", ${PRODUCT_SQL} AS product,
          sum(i."amount") AS amount, count(*) AS n
        FROM "Invoice" i
        WHERE ${paidIn(from, to)}
        GROUP BY 1, 2
        ORDER BY 3 DESC, 1`;

      const monthRows = await tx.$queryRaw<
        { month: string; product: Product; amount: number }[]
      >`
        SELECT to_char(date_trunc('month', i."paidAt" + interval '3 hours'), 'YYYY-MM') AS month,
          ${PRODUCT_SQL} AS product, sum(i."amount") AS amount
        FROM "Invoice" i
        WHERE ${paidIn(`${months[0]}-01`, to)}
        GROUP BY 1, 2`;

      const discounts = await tx.$queryRaw<
        { code: string; uses: bigint; discount: number; amount: number }[]
      >`
        SELECT d."code" AS code, count(*) AS uses,
          coalesce(sum(i."discountAmount"), 0) AS discount, sum(i."amount") AS amount
        FROM "Invoice" i JOIN "DiscountCode" d ON d.id = i."discountCodeId"
        WHERE ${paidIn(from, to)}
        GROUP BY 1
        ORDER BY 3 DESC, 1
        LIMIT ${CODE_LIMIT}`;

      // A trial's company bought a plan when it has a PAID period made after
      // the trial started (any time up to now)
      const trialReal =
        internalIds.length > 0
          ? Prisma.sql`AND t."identityId" NOT IN (
              SELECT id FROM "Identity" WHERE "userId" = ANY(${internalIds}::text[]))`
          : Prisma.empty;
      const trials = await tx.$queryRaw<
        {
          cur: boolean;
          started: bigint;
          converted: bigint;
          median: number | null;
        }[]
      >`
        SELECT ${KW_DAY('t."startsAt"')} >= ${from}::date AS cur,
          count(*) AS started,
          count(p.first_paid) AS converted,
          percentile_cont(0.5) WITHIN GROUP (
            ORDER BY EXTRACT(EPOCH FROM (p.first_paid - t."startsAt")) / 86400.0
          ) FILTER (WHERE p.first_paid IS NOT NULL) AS median
        FROM "CompanySubscription" t
        LEFT JOIN LATERAL (
          SELECT min(s."createdAt") AS first_paid FROM "CompanySubscription" s
          WHERE s."identityId" = t."identityId" AND s."kind" = 'PAID'
            AND s."createdAt" >= t."startsAt"
        ) p ON true
        WHERE t."kind" = 'TRIAL'
          AND ${KW_DAY('t."startsAt"')} BETWEEN ${previousFrom}::date AND ${to}::date
          ${trialReal}
        GROUP BY 1`;

      const subs = await tx.$queryRaw<
        { paid: bigint; expiring: bigint; trials: bigint; slots: bigint }[]
      >`
        SELECT
          count(*) FILTER (WHERE "kind" = 'PAID' AND "startsAt" <= ${nowUtc} AND "endsAt" > ${nowUtc}) AS paid,
          count(*) FILTER (WHERE "kind" = 'PAID' AND "endsAt" > ${nowUtc} AND "endsAt" <= ${soonUtc}) AS expiring,
          count(*) FILTER (WHERE "kind" = 'TRIAL' AND "startsAt" <= ${nowUtc} AND "endsAt" > ${nowUtc}) AS trials,
          (SELECT count(*) FROM "UserPlanSlot" WHERE "status" = 'ACTIVE') AS slots
        FROM "CompanySubscription"`;

      // Same queries as admin-billing-list.service getInvoices metrics
      const byStatus = await tx.invoice.groupBy({
        by: ['status'],
        _count: { _all: true },
        _sum: { amount: true },
      });
      return {
        periods,
        byPlan,
        monthRows,
        discounts,
        trials,
        subs: subs[0],
        byStatus,
      };
    });

    const period = (cur: boolean) => {
      const row = r.periods.find((p) => p.cur === cur);
      const amount = kwd(row?.amount);
      const n = Number(row?.n ?? 0);
      return {
        amount,
        n,
        accounts: Number(row?.accounts ?? 0),
        discount: kwd(row?.discount),
        average: n > 0 ? kwd(amount / n) : null,
      };
    };
    const c = period(true);
    const p = period(false);

    const byProduct = Object.fromEntries(
      PRODUCTS.map((k) => [k, { amount: 0, count: 0 }]),
    ) as Record<Product, Money>;
    for (const row of r.byPlan) {
      byProduct[row.product].amount += Number(row.amount);
      byProduct[row.product].count += Number(row.n);
    }
    for (const k of PRODUCTS) byProduct[k].amount = kwd(byProduct[k].amount);

    const monthMap = new Map(
      months.map((m) => [
        m,
        Object.fromEntries(PRODUCTS.map((k) => [k, 0])) as Record<
          Product,
          number
        >,
      ]),
    );
    for (const row of r.monthRows) {
      const m = monthMap.get(row.month);
      if (m) m[row.product] = kwd(m[row.product] + Number(row.amount));
    }

    const trial = (cur: boolean) => {
      const row = r.trials.find((t) => t.cur === cur);
      const started = Number(row?.started ?? 0);
      const converted = Number(row?.converted ?? 0);
      return { started, converted, rate: ratio(converted, started) };
    };
    const curTrials = r.trials.find((t) => t.cur);

    const status = (s: string) => r.byStatus.find((g) => g.status === s);
    const money = (s: string): Money => ({
      amount: kwd(status(s)?._sum.amount),
      count: status(s)?._count._all ?? 0,
    });

    return {
      ...range,
      timezone: 'Asia/Kuwait',
      currency: 'KWD',
      excludeInternal,
      kpis: {
        revenue: {
          current: c.amount,
          previous: p.amount,
          changePct: percentChange(c.amount, p.amount),
        },
        paidInvoices: { current: c.n, previous: p.n },
        payingAccounts: { current: c.accounts, previous: p.accounts },
        averageInvoice: { current: c.average, previous: p.average },
        discountGiven: { current: c.discount, previous: p.discount },
      },
      byProduct,
      byPlan: r.byPlan.slice(0, PLAN_LIMIT).map((row) => ({
        planName: row.planName,
        product: row.product,
        amount: kwd(row.amount),
        count: Number(row.n),
      })),
      months: months.map((month) => {
        const m = monthMap.get(month)!;
        return {
          month,
          ...m,
          total: kwd(PRODUCTS.reduce((s, k) => s + m[k], 0)),
        };
      }),
      discounts: r.discounts.map((row) => ({
        code: row.code,
        uses: Number(row.uses),
        discountGiven: kwd(row.discount),
        revenue: kwd(row.amount),
      })),
      trials: {
        current: trial(true),
        previous: trial(false),
        medianDaysToPaid:
          curTrials?.median === null || curTrials?.median === undefined
            ? null
            : Math.round(Number(curTrials.median) * 10) / 10,
      },
      subscriptions: {
        companyPaidActive: Number(r.subs?.paid ?? 0),
        companyPaidExpiring30d: Number(r.subs?.expiring ?? 0),
        companyTrialsActive: Number(r.subs?.trials ?? 0),
        adSlotsActive: Number(r.subs?.slots ?? 0),
      },
      allTime: {
        revenuePaid: kwd(status('PAID')?._sum.amount),
        total: r.byStatus.reduce((s, g) => s + g._count._all, 0),
        paid: money('PAID').count,
        pending: money('PENDING').count + money('OVERDUE').count,
        cancelled: money('CANCELLED').count,
        unpaid: { pending: money('PENDING'), overdue: money('OVERDUE') },
      },
    };
  }
}
