import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import {
  addDays,
  daysBetween,
  isDay,
  kuwaitDay,
} from '../../analytics/activity/kuwait-day';
import {
  ActivityCountsRow,
  ActivityDayPoint,
  MAU_DAYS,
  WAU_DAYS,
  shapeActivityDays,
} from './admin-activity-math';

// Longest range one request may ask for (the counts scan 27 extra days)
export const MAX_RANGE_DAYS = 92;
const DEFAULT_RANGE_DAYS = 30;

export interface AdminActivityResponse {
  from: string;
  to: string;
  timezone: 'Asia/Kuwait';
  // The first Kuwait day with any row: history starts when this shipped
  historyStartsOn: string | null;
  // Admin accounts (User.isAdmin) are left out of every number
  excludesAdmins: true;
  days: ActivityDayPoint[];
}

type Bigints<T> = {
  [K in keyof T]: K extends 'day' ? string : bigint | number;
};

/**
 * «النشاط اليومي» (GET /admin/analytics/activity): DAU, WAU, MAU,
 * stickiness and new vs returning per Kuwait day, counted both per account
 * and per persona (owner decision D5 is open). Read only.
 */
@Injectable()
export class AdminActivityService {
  constructor(private readonly prisma: PrismaService) {}

  /** The range asked for, with defaults, checked; throws 400 when invalid. */
  resolveRange(
    query: { from?: string; to?: string },
    now = new Date(),
  ): { from: string; to: string; today: string } {
    const today = kuwaitDay(now);
    if (query.from && !isDay(query.from))
      throw new BadRequestException('from: تاريخ غير صحيح');
    if (query.to && !isDay(query.to))
      throw new BadRequestException('to: تاريخ غير صحيح');
    // Nothing exists after today
    const to = query.to && query.to < today ? query.to : today;
    const from = query.from ?? addDays(to, -(DEFAULT_RANGE_DAYS - 1));
    if (from > to) throw new BadRequestException('بداية المدة بعد نهايتها');
    if (daysBetween(from, to) + 1 > MAX_RANGE_DAYS)
      throw new BadRequestException(
        `أقصى مدة ${MAX_RANGE_DAYS} يوماً في الطلب الواحد`,
      );
    return { from, to, today };
  }

  async activity(
    query: { from?: string; to?: string },
    now = new Date(),
  ): Promise<AdminActivityResponse> {
    const { from, to, today } = this.resolveRange(query, now);
    const [rows, historyStartsOn] = await this.prisma.$transaction(
      async (tx) => {
        // A heavy range must not hold a connection for long
        await tx.$executeRaw`SET LOCAL statement_timeout = '15s'`;
        // Room for its sorts in memory, for this query only
        await tx.$executeRaw`SET LOCAL work_mem = '32MB'`;
        // One pass, linear in rows: every active day of an account (or
        // persona) opens a 7-day and a 28-day interval that ends early at its
        // next active day, so the intervals never overlap; WAU / MAU on a day
        // is the running sum of intervals opened minus closed by then. (A
        // count(DISTINCT) over a 28-day join took 87 s for 30 days at 2,500
        // daily users on a test database.)
        const counts = await tx.$queryRaw<Bigints<ActivityCountsRow>[]>`
          WITH base AS (
            SELECT a."day", a."userId", a."identityId", a."identityType",
                   (u."createdAt" + interval '3 hours')::date AS "accountDay",
                   (i."createdAt" + interval '3 hours')::date AS "personaDay"
            FROM "ActivityDay" a
            JOIN "User" u ON u."id" = a."userId"
            JOIN "Identity" i ON i."id" = a."identityId"
            WHERE a."day" BETWEEN (${from}::date - ${MAU_DAYS - 1}::int) AND ${to}::date
              AND u."isAdmin" = false
          ),
          acc AS (
            SELECT "day", LEAD("day") OVER (PARTITION BY "userId" ORDER BY "day") AS "next"
            FROM (SELECT DISTINCT "userId", "day" FROM base) x
          ),
          per AS (
            SELECT "day", LEAD("day") OVER (PARTITION BY "identityId" ORDER BY "day") AS "next"
            FROM base
          ),
          ev AS (
            SELECT "day" AS d, 1 AS wa, 1 AS ma, 0 AS wp, 0 AS mp FROM acc
            UNION ALL SELECT LEAST("day" + ${WAU_DAYS}::int, COALESCE("next", "day" + ${WAU_DAYS}::int)), -1, 0, 0, 0 FROM acc
            UNION ALL SELECT LEAST("day" + ${MAU_DAYS}::int, COALESCE("next", "day" + ${MAU_DAYS}::int)), 0, -1, 0, 0 FROM acc
            UNION ALL SELECT "day", 0, 0, 1, 1 FROM per
            UNION ALL SELECT LEAST("day" + ${WAU_DAYS}::int, COALESCE("next", "day" + ${WAU_DAYS}::int)), 0, 0, -1, 0 FROM per
            UNION ALL SELECT LEAST("day" + ${MAU_DAYS}::int, COALESCE("next", "day" + ${MAU_DAYS}::int)), 0, 0, 0, -1 FROM per
          ),
          delta AS (
            SELECT d, sum(wa) AS wa, sum(ma) AS ma, sum(wp) AS wp, sum(mp) AS mp
            FROM ev GROUP BY d
          ),
          running AS (
            SELECT s."day",
              sum(COALESCE(delta.wa, 0)) OVER w AS "wauAccounts",
              sum(COALESCE(delta.ma, 0)) OVER w AS "mauAccounts",
              sum(COALESCE(delta.wp, 0)) OVER w AS "wauPersonas",
              sum(COALESCE(delta.mp, 0)) OVER w AS "mauPersonas"
            FROM (
              SELECT generate_series(${from}::date - ${MAU_DAYS - 1}::int, ${to}::date, interval '1 day')::date AS "day"
            ) s
            LEFT JOIN delta ON delta.d = s."day"
            WINDOW w AS (ORDER BY s."day")
          ),
          daily AS (
            SELECT "day",
              count(DISTINCT "userId") AS "dauAccounts",
              count(DISTINCT "userId") FILTER (WHERE "accountDay" = "day") AS "newAccounts",
              count(*) AS "dauPersonas",
              count(*) FILTER (WHERE "personaDay" = "day") AS "newPersonas",
              count(*) FILTER (WHERE "identityType" = 'INDIVIDUAL') AS "individual",
              count(*) FILTER (WHERE "identityType" = 'COMPANY') AS "company",
              count(*) FILTER (WHERE "identityType" = 'OFFICE') AS "office",
              count(*) FILTER (WHERE "identityType" = 'PROVIDER') AS "provider"
            FROM base WHERE "day" >= ${from}::date
            GROUP BY "day"
          )
          SELECT to_char(r."day", 'YYYY-MM-DD') AS "day",
            COALESCE(d."dauAccounts", 0) AS "dauAccounts",
            r."wauAccounts", r."mauAccounts",
            COALESCE(d."newAccounts", 0) AS "newAccounts",
            COALESCE(d."dauPersonas", 0) AS "dauPersonas",
            r."wauPersonas", r."mauPersonas",
            COALESCE(d."newPersonas", 0) AS "newPersonas",
            COALESCE(d."individual", 0) AS "individual",
            COALESCE(d."company", 0) AS "company",
            COALESCE(d."office", 0) AS "office",
            COALESCE(d."provider", 0) AS "provider"
          FROM running r
          LEFT JOIN daily d ON d."day" = r."day"
          WHERE r."day" >= ${from}::date
          ORDER BY r."day"`;
        const first = await tx.$queryRaw<{ day: string | null }[]>`
          SELECT to_char(min("day"), 'YYYY-MM-DD') AS "day" FROM "ActivityDay"`;
        return [counts, first[0]?.day ?? null] as const;
      },
    );

    const numeric = rows.map((r) => {
      const out = { day: r.day } as ActivityCountsRow;
      for (const [key, value] of Object.entries(r)) {
        if (key !== 'day')
          (out as unknown as Record<string, number>)[key] = Number(value);
      }
      return out;
    });

    return {
      from,
      to,
      timezone: 'Asia/Kuwait',
      historyStartsOn,
      excludesAdmins: true,
      days: shapeActivityDays(from, to, numeric, historyStartsOn, today),
    };
  }
}
