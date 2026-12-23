import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';
import { SUSPEND_REASONS } from '../../../users/dto/suspend-account.dto';
import {
  internalAccountsWhere,
  percentChange,
} from '../../services/dashboard/dashboard-metrics.rules';
import {
  CohortCountRow,
  CohortRow,
  GROWTH_DEFAULT_DAYS,
  GROWTH_MAX_DAYS,
  GrowthDay,
  GrowthDayRow,
  GrowthIdentityType,
  IDENTITY_TYPES,
  LifecycleCountRow,
  LifecycleWeek,
  RETENTION_OFFSETS,
  SIGN_UP_METHODS,
  SOCIAL_SIGNUP_WINDOW_MINUTES,
  SignUpMethod,
  averageRetention,
  cellState,
  cohortWeeks,
  lifecycleWeeks,
  shapeCohorts,
  shapeGrowthDays,
  shapeLifecycle,
  weekStartOf,
} from './growth-math';

type SuspendReason = (typeof SUSPEND_REASONS)[number];

export interface AdminGrowthResponse {
  from: string;
  to: string;
  // The same number of days just before `from`
  previousFrom: string;
  previousTo: string;
  timezone: 'Asia/Kuwait';
  excludedAccounts: number;
  days: GrowthDay[];
  totals: {
    newAccounts: number;
    previousNewAccounts: number;
    // null when the previous period had none: the page shows «جديد»
    changePct: number | null;
    newPersonas: Record<GrowthIdentityType, number>;
    signUpMethods: Record<SignUpMethod, number>;
    suspensions: {
      // Self-suspensions started in the range, and how many accounts
      started: number;
      accounts: number;
      // Of those, back already
      reactivated: number;
      // For 7/14/30 days, not «until I come back»
      timed: number;
      // A suspension can give several reasons
      reasons: Record<SuspendReason, number>;
    };
  };
}

export interface AdminRetentionResponse {
  today: string;
  timezone: 'Asia/Kuwait';
  weekStartsOn: 'saturday';
  historyStartsOn: string | null;
  excludedAccounts: number;
  cohorts: CohortRow[];
  // Size-weighted share per column, final cells only
  average: (number | null)[];
  lifecycle: LifecycleWeek[];
}

export interface CohortUser {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  createdDay: string;
  lastActiveDay: string | null;
}

export interface AdminCohortUsersResponse {
  week: string;
  n: number;
  active: boolean;
  total: number;
  page: number;
  pageSize: number;
  users: CohortUser[];
}

interface CohortSqlRow {
  wk: string;
  n: number;
  size: bigint;
  active: bigint;
}

interface LifecycleSqlRow {
  wk: string;
  new: bigint;
  returning: bigint;
  resurrecting: bigint;
  dormant: bigint;
}

// Kuwait day / week of a timestamp column, in SQL
const KW_DAY = (col: Prisma.Sql) =>
  Prisma.sql`((${col} + interval '3 hours')::date)`;
const KW_WEEK = (day: Prisma.Sql) =>
  Prisma.sql`((${day}) - ((EXTRACT(DOW FROM (${day}))::int + 1) % 7))::date`;

/**
 * «النمو والاحتفاظ» (super-admin plan P1-2): new accounts and personas,
 * how people signed up, self-suspensions, weekly retention cohorts and the
 * lifecycle bars. Read only; counts per account (D5, provisional); weeks
 * start Saturday (D9, provisional); internal accounts left out.
 */
@Injectable()
export class AdminGrowthService {
  constructor(private readonly prisma: PrismaService) {}

  resolveRange(
    query: { from?: string; to?: string },
    now = new Date(),
  ): { from: string; to: string; today: string } {
    const today = kuwaitDay(now);
    if (query.from && !isDay(query.from))
      throw new BadRequestException('from: تاريخ غير صحيح');
    if (query.to && !isDay(query.to))
      throw new BadRequestException('to: تاريخ غير صحيح');
    const to = query.to && query.to < today ? query.to : today;
    const from = query.from ?? addDays(to, -(GROWTH_DEFAULT_DAYS - 1));
    if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
    if (daysBetween(from, to) + 1 > GROWTH_MAX_DAYS)
      throw new BadRequestException(
        `أقصى مدة ${GROWTH_MAX_DAYS} يوماً في الطلب الواحد`,
      );
    return { from, to, today };
  }

  private async internalIds(): Promise<string[]> {
    const rows = await this.prisma.user.findMany({
      where: internalAccountsWhere(),
      select: { id: true },
    });
    return rows.map((r) => r.id);
  }

  async growth(
    query: { from?: string; to?: string },
    now = new Date(),
  ): Promise<AdminGrowthResponse> {
    const { from, to, today } = this.resolveRange(query, now);
    const length = daysBetween(from, to) + 1;
    const previousTo = addDays(from, -1);
    const previousFrom = addDays(from, -length);
    const internal = await this.internalIds();

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;

      const accounts = await tx.$queryRaw<{ day: string; n: bigint }[]>`
        SELECT to_char(${KW_DAY(Prisma.sql`u."createdAt"`)}, 'YYYY-MM-DD') AS "day", count(*) AS n
        FROM "User" u
        WHERE ${KW_DAY(Prisma.sql`u."createdAt"`)} BETWEEN ${previousFrom}::date AND ${to}::date
          AND u."id" <> ALL(${internal}::text[])
        GROUP BY 1`;

      const personas = await tx.$queryRaw<
        { day: string; type: GrowthIdentityType; n: bigint }[]
      >`
        SELECT to_char(${KW_DAY(Prisma.sql`i."createdAt"`)}, 'YYYY-MM-DD') AS "day",
               i."type"::text AS "type", count(*) AS n
        FROM "Identity" i
        WHERE ${KW_DAY(Prisma.sql`i."createdAt"`)} BETWEEN ${from}::date AND ${to}::date
          AND i."userId" <> ALL(${internal}::text[])
        GROUP BY 1, 2`;

      // How each new account signed up: a social login made with it, else
      // the identifier it signs in with
      const methods = await tx.$queryRaw<{ method: SignUpMethod; n: bigint }[]>`
        SELECT m.method, count(*) AS n FROM (
          SELECT CASE
            WHEN s."provider" = 'GOOGLE' THEN 'google'
            WHEN s."provider" = 'APPLE' THEN 'apple'
            WHEN u."loginMethod" = 'EMAIL' THEN 'email'
            WHEN u."loginMethod" = 'PHONE' OR u."phone" IS NOT NULL THEN 'phone'
            ELSE 'email'
          END AS method
          FROM "User" u
          LEFT JOIN LATERAL (
            SELECT sa."provider" FROM "SocialAccount" sa
            WHERE sa."userId" = u."id"
              AND sa."createdAt" <= u."createdAt" + make_interval(mins => ${SOCIAL_SIGNUP_WINDOW_MINUTES}::int)
            ORDER BY sa."createdAt" LIMIT 1
          ) s ON true
          WHERE ${KW_DAY(Prisma.sql`u."createdAt"`)} BETWEEN ${from}::date AND ${to}::date
            AND u."id" <> ALL(${internal}::text[])
        ) m GROUP BY 1`;

      const suspensions = await tx.$queryRaw<
        {
          started: bigint;
          accounts: bigint;
          reactivated: bigint;
          timed: bigint;
        }[]
      >`
        SELECT count(*) AS started, count(DISTINCT s."userId") AS accounts,
               count(*) FILTER (WHERE s."reactivatedAt" IS NOT NULL) AS reactivated,
               count(*) FILTER (WHERE s."until" IS NOT NULL) AS timed
        FROM "AccountSuspension" s
        WHERE ${KW_DAY(Prisma.sql`s."createdAt"`)} BETWEEN ${from}::date AND ${to}::date
          AND s."userId" <> ALL(${internal}::text[])`;

      const reasons = await tx.$queryRaw<{ reason: string; n: bigint }[]>`
        SELECT r.reason, count(*) AS n
        FROM "AccountSuspension" s, unnest(s."reasons") AS r(reason)
        WHERE ${KW_DAY(Prisma.sql`s."createdAt"`)} BETWEEN ${from}::date AND ${to}::date
          AND s."userId" <> ALL(${internal}::text[])
        GROUP BY 1`;

      return { accounts, personas, methods, suspensions, reasons };
    });

    const byDay = new Map<string, GrowthDayRow>();
    const dayRow = (day: string) => {
      let r = byDay.get(day);
      if (!r) {
        r = {
          day,
          accounts: 0,
          INDIVIDUAL: 0,
          COMPANY: 0,
          OFFICE: 0,
          PROVIDER: 0,
        };
        byDay.set(day, r);
      }
      return r;
    };
    let newAccounts = 0;
    let previousNewAccounts = 0;
    for (const r of result.accounts) {
      const n = Number(r.n);
      if (r.day >= from) {
        dayRow(r.day).accounts = n;
        newAccounts += n;
      } else previousNewAccounts += n;
    }
    const newPersonas = Object.fromEntries(
      IDENTITY_TYPES.map((t) => [t, 0]),
    ) as Record<GrowthIdentityType, number>;
    for (const r of result.personas) {
      if (!(IDENTITY_TYPES as readonly string[]).includes(r.type)) continue;
      const n = Number(r.n);
      dayRow(r.day)[r.type] = n;
      newPersonas[r.type] += n;
    }
    const signUpMethods = Object.fromEntries(
      SIGN_UP_METHODS.map((m) => [m, 0]),
    ) as Record<SignUpMethod, number>;
    for (const r of result.methods) signUpMethods[r.method] = Number(r.n);
    const reasonCounts = Object.fromEntries(
      SUSPEND_REASONS.map((r) => [r, 0]),
    ) as Record<SuspendReason, number>;
    for (const r of result.reasons) {
      if ((SUSPEND_REASONS as readonly string[]).includes(r.reason))
        reasonCounts[r.reason as SuspendReason] = Number(r.n);
    }
    const s = result.suspensions[0];

    return {
      from,
      to,
      previousFrom,
      previousTo,
      timezone: 'Asia/Kuwait',
      excludedAccounts: internal.length,
      days: shapeGrowthDays(from, to, [...byDay.values()], today),
      totals: {
        newAccounts,
        previousNewAccounts,
        changePct: percentChange(newAccounts, previousNewAccounts),
        newPersonas,
        signUpMethods,
        suspensions: {
          started: Number(s?.started ?? 0),
          accounts: Number(s?.accounts ?? 0),
          reactivated: Number(s?.reactivated ?? 0),
          timed: Number(s?.timed ?? 0),
          reasons: reasonCounts,
        },
      },
    };
  }

  /**
   * Weekly cohorts, "return on or after": of the accounts created in week
   * W, how many were active in week W+n or any later week. An account's
   * last active day is enough for that, so one pass over ActivityDay.
   */
  async retention(now = new Date()): Promise<AdminRetentionResponse> {
    const today = kuwaitDay(now);
    const internal = await this.internalIds();

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;
      const first = await tx.$queryRaw<{ day: string | null }[]>`
        SELECT to_char(min("day"), 'YYYY-MM-DD') AS "day" FROM "ActivityDay"`;
      const historyStartsOn = first[0]?.day ?? null;
      const weeks = cohortWeeks(today, historyStartsOn);
      const lWeeks = lifecycleWeeks(today);
      if (!historyStartsOn || weeks.length === 0)
        return {
          historyStartsOn,
          weeks,
          lWeeks,
          cohort: [] as CohortSqlRow[],
          life: [] as LifecycleSqlRow[],
        };

      const firstWeek = weeks[0];
      const cohort = await tx.$queryRaw<CohortSqlRow[]>`
        WITH cw AS (
          SELECT u."id", ${KW_WEEK(KW_DAY(Prisma.sql`u."createdAt"`))} AS wk
          FROM "User" u
          WHERE ${KW_DAY(Prisma.sql`u."createdAt"`)} BETWEEN ${firstWeek}::date AND ${today}::date
            AND u."id" <> ALL(${internal}::text[])
        ),
        last AS (
          SELECT a."userId", max(a."day") AS last
          FROM "ActivityDay" a JOIN cw ON cw."id" = a."userId"
          GROUP BY 1
        )
        SELECT to_char(cw.wk, 'YYYY-MM-DD') AS wk, g.n::int AS n,
               count(*) AS size,
               count(*) FILTER (WHERE l.last >= cw.wk + 7 * g.n) AS active
        FROM cw
        LEFT JOIN last l ON l."userId" = cw."id"
        CROSS JOIN generate_series(0, ${RETENTION_OFFSETS}::int) AS g(n)
        GROUP BY cw.wk, g.n`;

      // New: created that week; returning: active this week and the one
      // before; resurrecting: active this week, not the one before, created
      // earlier; dormant: active the week before, not this one (shown
      // below zero)
      const lFirst = lWeeks[0];
      const lLast = lWeeks[lWeeks.length - 1];
      const life = await tx.$queryRaw<LifecycleSqlRow[]>`
        WITH w AS (
          SELECT DISTINCT a."userId", ${KW_WEEK(Prisma.sql`a."day"`)} AS wk
          FROM "ActivityDay" a
          WHERE a."day" BETWEEN (${lFirst}::date - 7) AND (${lLast}::date + 6)
            AND a."userId" <> ALL(${internal}::text[])
        ),
        pairs AS (
          SELECT COALESCE(c.wk, p.wk + 7) AS wk, c."userId" AS cu, p."userId" AS pu,
                 COALESCE(c."userId", p."userId") AS uid
          FROM w c FULL JOIN w p ON p."userId" = c."userId" AND p.wk = c.wk - 7
        )
        SELECT to_char(pr.wk, 'YYYY-MM-DD') AS wk,
          count(*) FILTER (WHERE pr.cu IS NOT NULL AND ${KW_DAY(Prisma.sql`u."createdAt"`)} >= pr.wk) AS "new",
          count(*) FILTER (WHERE pr.cu IS NOT NULL AND pr.pu IS NOT NULL AND ${KW_DAY(Prisma.sql`u."createdAt"`)} < pr.wk) AS "returning",
          count(*) FILTER (WHERE pr.cu IS NOT NULL AND pr.pu IS NULL AND ${KW_DAY(Prisma.sql`u."createdAt"`)} < pr.wk) AS "resurrecting",
          count(*) FILTER (WHERE pr.cu IS NULL) AS "dormant"
        FROM pairs pr JOIN "User" u ON u."id" = pr.uid
        WHERE pr.wk BETWEEN ${lFirst}::date AND ${lLast}::date
        GROUP BY pr.wk`;
      return { historyStartsOn, weeks, lWeeks, cohort, life };
    });

    const cohortRows: CohortCountRow[] = result.cohort.map((r) => ({
      wk: r.wk,
      n: Number(r.n),
      size: Number(r.size),
      active: Number(r.active),
    }));
    const lifeRows: LifecycleCountRow[] = result.life.map((r) => ({
      wk: r.wk,
      new: Number(r.new),
      returning: Number(r.returning),
      resurrecting: Number(r.resurrecting),
      dormant: Number(r.dormant),
    }));
    const cohorts = shapeCohorts(
      result.weeks,
      cohortRows,
      today,
      result.historyStartsOn,
    );
    return {
      today,
      timezone: 'Asia/Kuwait',
      weekStartsOn: 'saturday',
      historyStartsOn: result.historyStartsOn,
      excludedAccounts: internal.length,
      cohorts,
      average: averageRetention(cohorts),
      lifecycle: shapeLifecycle(
        result.lWeeks,
        lifeRows,
        today,
        result.historyStartsOn,
      ),
    };
  }

  /** The accounts behind one heat-map cell (needs users.view). */
  async cohortUsers(
    query: { week: string; n: number; active?: boolean; page?: number },
    now = new Date(),
  ): Promise<AdminCohortUsersResponse> {
    const today = kuwaitDay(now);
    const { week, n } = query;
    const active = query.active ?? true;
    const page = Math.max(1, query.page ?? 1);
    const pageSize = 50;
    if (!isDay(week) || weekStartOf(week) !== week)
      throw new BadRequestException('week: بداية أسبوع (السبت) غير صحيحة');
    if (!Number.isInteger(n) || n < 0 || n > RETENTION_OFFSETS)
      throw new BadRequestException(`n: من 0 إلى ${RETENTION_OFFSETS}`);
    if (week > weekStartOf(today))
      throw new BadRequestException('هذا الأسبوع لم يبدأ بعد');
    // A future cell has no members yet; asking is a mistake, not an empty list
    if (cellState(week, n, today, '0000-01-01') === 'future')
      throw new BadRequestException('هذه الخانة لم يحن وقتها بعد');
    const internal = await this.internalIds();
    const threshold = addDays(week, 7 * n);
    const weekEnd = addDays(week, 6);
    const condition = active
      ? Prisma.sql`l.last >= ${threshold}::date`
      : Prisma.sql`(l.last IS NULL OR l.last < ${threshold}::date)`;

    const rows = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '10s'`;
      return tx.$queryRaw<
        {
          id: string;
          name: string | null;
          phone: string | null;
          email: string | null;
          createdDay: string;
          lastActiveDay: string | null;
          total: bigint;
        }[]
      >`
        WITH cw AS (
          SELECT u."id", u."name", u."phone", u."email", u."createdAt"
          FROM "User" u
          WHERE ${KW_DAY(Prisma.sql`u."createdAt"`)} BETWEEN ${week}::date AND ${weekEnd}::date
            AND u."id" <> ALL(${internal}::text[])
        ),
        last AS (
          SELECT a."userId", max(a."day") AS last
          FROM "ActivityDay" a JOIN cw ON cw."id" = a."userId"
          GROUP BY 1
        )
        SELECT cw."id", cw."name", cw."phone", cw."email",
               to_char(${KW_DAY(Prisma.sql`cw."createdAt"`)}, 'YYYY-MM-DD') AS "createdDay",
               to_char(l.last, 'YYYY-MM-DD') AS "lastActiveDay",
               count(*) OVER () AS total
        FROM cw LEFT JOIN last l ON l."userId" = cw."id"
        WHERE ${condition}
        ORDER BY cw."createdAt", cw."id"
        LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;
    });

    return {
      week,
      n,
      active,
      total: Number(rows[0]?.total ?? 0),
      page,
      pageSize,
      users: rows.map((r) => ({
        id: r.id,
        name: r.name,
        phone: r.phone,
        email: r.email,
        createdDay: r.createdDay,
        lastActiveDay: r.lastActiveDay,
      })),
    };
  }
}
