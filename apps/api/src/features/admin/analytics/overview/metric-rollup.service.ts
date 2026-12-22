import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  addDays,
  daysBetween,
  kuwaitDay,
} from '../../../analytics/activity/kuwait-day';
import { internalAccountsWhere } from '../../services/dashboard/dashboard-metrics.rules';
import {
  BACKFILL_DAYS,
  listingsLiveRows,
  MAU_WINDOW_DAYS,
  METRIC,
  RECOMPUTE_DAYS,
} from './overview-metrics';

interface Row {
  metric: string;
  day: string;
  dimKey: string;
  dimValue: string;
  value: number;
}

/**
 * «rollup-daily» (super-admin plan E4): fills MetricDaily, which the
 * overview reads. At 03:30 Kuwait, and once when the API starts (so a fresh
 * deploy has numbers): the last 3 days are rebuilt from the business tables
 * (late payments, deleted chats), any day missing in the last 400 is filled
 * in, and the live-ads snapshot is taken for the day that just ended if it
 * isn't there yet. Internal accounts (admins, App Store review, QA numbers)
 * are left out, as on the dashboard. Read-only on every other table.
 */
@Injectable()
export class MetricRollupService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MetricRollupService.name);
  private running: Promise<void> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    // Not in tests, and never blocking start-up
    if (process.env.NODE_ENV === 'test') return;
    setTimeout(() => void this.run().catch(() => undefined), 30_000).unref();
  }

  @Cron('30 3 * * *', { name: 'rollup-daily', timeZone: 'Asia/Kuwait' })
  async nightly() {
    await this.run();
  }

  /** One run at a time in this process (one API container). */
  run(now = new Date()): Promise<void> {
    if (!this.running) {
      this.running = this.rollup(now)
        .catch((err: unknown) => {
          this.logger.error(`rollup-daily failed: ${String(err)}`);
          throw err;
        })
        .finally(() => {
          this.running = null;
        });
    }
    return this.running;
  }

  private async rollup(now: Date) {
    const started = Date.now();
    const yesterday = addDays(kuwaitDay(now), -1);
    const earliest = addDays(yesterday, -(BACKFILL_DAYS - 1));
    const days = await this.daysToCompute(earliest, yesterday);
    const internalIds = (
      await this.prisma.user.findMany({
        where: internalAccountsWhere(),
        select: { id: true },
      })
    ).map((u) => u.id);

    if (days.length > 0) {
      const from = days[0];
      const rows = [
        ...(await this.accountsNew(from, yesterday, internalIds)),
        ...(await this.conversationsStarted(from, yesterday, internalIds)),
        ...(await this.revenue(from, yesterday, internalIds)),
        ...(await this.activity(from, yesterday, internalIds)),
      ];
      await this.replace(days, rows);
    }
    await this.snapshotListings(yesterday, internalIds);
    this.logger.log(
      `rollup-daily: ${days.length} day(s) to ${yesterday} in ${Date.now() - started} ms`,
    );
  }

  /** The last RECOMPUTE_DAYS days, plus any earlier day with no rollup yet. */
  private async daysToCompute(
    earliest: string,
    yesterday: string,
  ): Promise<string[]> {
    const done = await this.prisma.$queryRaw<{ day: string }[]>`
      SELECT DISTINCT to_char("day", 'YYYY-MM-DD') AS "day" FROM "MetricDaily"
      WHERE "metric" = ${METRIC.accountsNew}
        AND "day" BETWEEN ${earliest}::date AND ${yesterday}::date`;
    const have = new Set(done.map((r) => r.day));
    const recomputeFrom = addDays(yesterday, -(RECOMPUTE_DAYS - 1));
    const out: string[] = [];
    for (let d = earliest; d <= yesterday; d = addDays(d, 1)) {
      if (d >= recomputeFrom || !have.has(d)) out.push(d);
    }
    return out;
  }

  // Each flow metric for every day of [from, to], zeros included, so a
  // day's rows are complete once written
  private zeros(
    metric: string,
    from: string,
    to: string,
    dimKey = '',
    dimValues = [''],
  ): Row[] {
    const out: Row[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      for (const dimValue of dimValues)
        out.push({ metric, day: d, dimKey, dimValue, value: 0 });
    }
    return out;
  }

  private fill(
    base: Row[],
    found: { day: string; dim?: string; value: number | bigint }[],
  ): Row[] {
    const index = new Map(base.map((r) => [`${r.day}|${r.dimValue}`, r]));
    for (const f of found) {
      const row = index.get(`${f.day}|${f.dim ?? ''}`);
      if (row) row.value = Number(f.value);
    }
    return base;
  }

  private async accountsNew(from: string, to: string, internalIds: string[]) {
    const found = await this.prisma.$queryRaw<{ day: string; value: bigint }[]>`
      SELECT to_char(("createdAt" + interval '3 hours')::date, 'YYYY-MM-DD') AS "day", count(*) AS "value"
      FROM "User"
      WHERE ("createdAt" + interval '3 hours')::date BETWEEN ${from}::date AND ${to}::date
        AND "id" <> ALL(${internalIds}::text[])
      GROUP BY 1`;
    return this.fill(this.zeros(METRIC.accountsNew, from, to), found);
  }

  private async conversationsStarted(
    from: string,
    to: string,
    internalIds: string[],
  ) {
    const found = await this.prisma.$queryRaw<{ day: string; value: bigint }[]>`
      SELECT to_char((c."createdAt" + interval '3 hours')::date, 'YYYY-MM-DD') AS "day", count(*) AS "value"
      FROM "Conversation" c
      LEFT JOIN "Identity" s ON s."id" = c."startedByIdentityId"
      WHERE (c."createdAt" + interval '3 hours')::date BETWEEN ${from}::date AND ${to}::date
        AND EXISTS (SELECT 1 FROM "Message" m WHERE m."conversationId" = c."id")
        AND (s."userId" IS NULL OR s."userId" <> ALL(${internalIds}::text[]))
      GROUP BY 1`;
    return this.fill(this.zeros(METRIC.conversationsStarted, from, to), found);
  }

  private async revenue(from: string, to: string, internalIds: string[]) {
    const found = await this.prisma.$queryRaw<
      { day: string; dim: string; value: number }[]
    >`
      SELECT to_char((i."paidAt" + interval '3 hours')::date, 'YYYY-MM-DD') AS "day",
        CASE
          WHEN i."companyPlanId" IS NOT NULL THEN 'company'
          WHEN i."featurePackageId" IS NOT NULL OR i."featureDays" IS NOT NULL THEN 'feature'
          WHEN i."planId" IS NOT NULL OR i."planPackageId" IS NOT NULL THEN 'plan'
          ELSE 'other'
        END AS "dim",
        SUM(i."amount")::float8 AS "value"
      FROM "Invoice" i
      JOIN "Identity" p ON p."id" = i."identityId"
      WHERE i."status" = 'PAID' AND i."paidAt" IS NOT NULL
        AND (i."paidAt" + interval '3 hours')::date BETWEEN ${from}::date AND ${to}::date
        AND p."userId" <> ALL(${internalIds}::text[])
      GROUP BY 1, 2`;
    return this.fill(
      this.zeros(METRIC.revenue, from, to, 'product', [
        'plan',
        'feature',
        'company',
        'other',
      ]),
      found.map((f) => ({
        ...f,
        value: Math.round(Number(f.value) * 1000) / 1000,
      })),
    );
  }

  // DAU for every day with history; MAU only once 28 days of history exist
  private async activity(from: string, to: string, internalIds: string[]) {
    const first = await this.prisma.$queryRaw<{ day: string | null }[]>`
      SELECT to_char(min("day"), 'YYYY-MM-DD') AS "day" FROM "ActivityDay"`;
    const historyStartsOn = first[0]?.day ?? null;
    if (!historyStartsOn || historyStartsOn > to) return [];
    const start = from > historyStartsOn ? from : historyStartsOn;
    const dau = await this.prisma.$queryRaw<{ day: string; value: bigint }[]>`
      SELECT to_char("day", 'YYYY-MM-DD') AS "day", count(DISTINCT "userId") AS "value"
      FROM "ActivityDay"
      WHERE "day" BETWEEN ${start}::date AND ${to}::date
        AND "userId" <> ALL(${internalIds}::text[])
      GROUP BY 1`;
    const rows = this.fill(this.zeros(METRIC.dau, start, to), dau);
    const mauFrom = addDays(historyStartsOn, MAU_WINDOW_DAYS - 1);
    for (
      let d = start > mauFrom ? start : mauFrom;
      d <= to;
      d = addDays(d, 1)
    ) {
      // One bounded window per day (28 days of rows)
      const mau = await this.prisma.$queryRaw<{ value: bigint }[]>`
        SELECT count(DISTINCT "userId") AS "value" FROM "ActivityDay"
        WHERE "day" BETWEEN (${d}::date - ${MAU_WINDOW_DAYS - 1}::int) AND ${d}::date
          AND "userId" <> ALL(${internalIds}::text[])`;
      rows.push({
        metric: METRIC.mau,
        day: d,
        dimKey: '',
        dimValue: '',
        value: Number(mau[0]?.value ?? 0),
      });
    }
    return rows;
  }

  /** The flows of these days, replaced as a whole (snapshots are kept). */
  private async replace(days: string[], rows: Row[]) {
    const flows = [
      METRIC.accountsNew,
      METRIC.conversationsStarted,
      METRIC.revenue,
      METRIC.dau,
      METRIC.mau,
    ];
    const byDay = new Map<string, Row[]>();
    for (const r of rows) byDay.set(r.day, [...(byDay.get(r.day) ?? []), r]);
    // A batch of days per transaction: a 400-day backfill is a few
    for (let i = 0; i < days.length; i += 31) {
      const batch = days.slice(i, i + 31);
      const data = batch.flatMap((d) => byDay.get(d) ?? []);
      await this.prisma.$transaction([
        this.prisma.metricDaily.deleteMany({
          where: {
            metric: { in: flows },
            day: { in: batch.map((d) => new Date(`${d}T00:00:00Z`)) },
          },
        }),
        this.prisma.metricDaily.createMany({
          data: data.map((r) => ({
            ...r,
            day: new Date(`${r.day}T00:00:00Z`),
          })),
        }),
      ]);
    }
  }

  /**
   * Ads live as `day` ended: taken once, the first run after it (03:30, or
   * a start-up later that day), and never rewritten, since a past day's
   * state can't be rebuilt.
   */
  private async snapshotListings(day: string, internalIds: string[]) {
    const date = new Date(`${day}T00:00:00Z`);
    const exists = await this.prisma.metricDaily.findFirst({
      where: { metric: METRIC.listingsLive, day: date },
      select: { day: true },
    });
    if (exists) return;
    // Taken more than a day late, it would describe a later day: skip it
    if (daysBetween(day, kuwaitDay(new Date())) > 1) return;
    // The total, and the same split by listing type and by governorate
    // (dimKey '' / 'type' / 'governorate'), all in one write
    const live = await this.prisma.$queryRaw<
      { type: string; governorate: string | null; value: bigint }[]
    >(Prisma.sql`
      SELECT pr."type"::text AS "type", pr."governorateId" AS "governorate",
             count(*) AS "value"
      FROM "Property" pr
      LEFT JOIN "Identity" o ON o."id" = pr."identityId"
      WHERE pr."status" = 'ACTIVE' AND pr."isHidden" = false
        AND (COALESCE(o."userId", pr."userId") IS NULL
             OR COALESCE(o."userId", pr."userId") <> ALL(${internalIds}::text[]))
      GROUP BY 1, 2`);
    await this.prisma.metricDaily.createMany({
      data: listingsLiveRows(
        live.map((r) => ({
          type: r.type,
          governorate: r.governorate,
          value: Number(r.value),
        })),
      ).map((r) => ({ metric: METRIC.listingsLive, day: date, ...r })),
    });
  }
}
