import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { kuwaitDay } from '../activity/kuwait-day';

// Raw events and install links are kept this many months (plan D3)
export const ANALYTICS_RETENTION_MONTHS = 13;
// Partitions made ahead of the current Kuwait month
export const MONTHS_AHEAD = 2;

const PARENT = 'AnalyticsEvent';
const PARTITION = /^AnalyticsEvent_p(\d{4})_(\d{2})$/;

/** A month as { y, m } (m 1-12), moved by `n` months. */
export function addMonths(
  y: number,
  m: number,
  n: number,
): { y: number; m: number } {
  const i = y * 12 + (m - 1) + n;
  return { y: Math.floor(i / 12), m: (i % 12) + 1 };
}

const pad = (m: number) => String(m).padStart(2, '0');
export const partitionName = (y: number, m: number) =>
  `${PARENT}_p${y}_${pad(m)}`;
const firstDay = (y: number, m: number) => `${y}-${pad(m)}-01`;

/** The months a run keeps or makes, and the first month it keeps. */
export function partitionPlan(now: Date) {
  const [y, m] = kuwaitDay(now).split('-').map(Number);
  const make = Array.from({ length: MONTHS_AHEAD + 1 }, (_, i) =>
    addMonths(y, m, i),
  );
  const keepFrom = addMonths(y, m, -ANALYTICS_RETENTION_MONTHS);
  return { make, keepFrom };
}

/** Partitions to drop: whole months before the first month kept. */
export function partitionsToDrop(
  names: string[],
  keepFrom: { y: number; m: number },
): string[] {
  const limit = keepFrom.y * 12 + keepFrom.m;
  return names.filter((n) => {
    const hit = PARTITION.exec(n);
    return !!hit && Number(hit[1]) * 12 + Number(hit[2]) < limit;
  });
}

/**
 * analytics-partitions (super-admin plan P2-1): at start-up and daily at
 * 03:10 Kuwait, makes the partitions of AnalyticsEvent for this month and
 * the next two, and drops the months older than 13 (retention, whole
 * partitions, no row-by-row delete). Install links older than 13 months go
 * too. Names are built from numbers only.
 */
@Injectable()
export class AnalyticsPartitionsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AnalyticsPartitionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    // In the background: start-up never waits for or fails on this
    void this.maintain().catch((e) =>
      this.logger.warn(`analytics partitions at start-up: ${String(e)}`),
    );
  }

  @Cron('10 3 * * *', { name: 'analytics-partitions', timeZone: 'Asia/Kuwait' })
  async scheduled(): Promise<number> {
    return this.maintain();
  }

  /** Returns how many partitions it made or dropped. */
  async maintain(now = new Date()): Promise<number> {
    const { make, keepFrom } = partitionPlan(now);
    let changed = 0;
    const existing = new Set(await this.partitions());
    for (const { y, m } of make) {
      if (existing.has(partitionName(y, m))) continue;
      await this.create(y, m);
      changed++;
    }
    for (const name of partitionsToDrop([...existing], keepFrom)) {
      await this.prisma
        .$executeRaw`DROP TABLE IF EXISTS ${Prisma.raw(`"${name}"`)}`;
      changed++;
    }
    const cutoff = firstDay(keepFrom.y, keepFrom.m);
    // Old rows that landed in the default partition, and old install links
    await this.prisma
      .$executeRaw`DELETE FROM "AnalyticsEvent_default" WHERE "day" < ${cutoff}::date`;
    await this.prisma.anonLink.deleteMany({
      where: { linkedAt: { lt: new Date(`${cutoff}T00:00:00Z`) } },
    });
    if (changed)
      this.logger.log(`analytics partitions: ${changed} made or dropped`);
    return changed;
  }

  async partitions(): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ name: string }[]>`
      SELECT c.relname AS name
      FROM pg_inherits i
      JOIN pg_class c ON c.oid = i.inhrelid
      JOIN pg_class p ON p.oid = i.inhparent
      WHERE p.relname = ${PARENT}`;
    return rows.map((r) => r.name);
  }

  /**
   * One month's partition. If the default partition already holds rows of
   * that month, they are moved into it in the same transaction (Postgres
   * refuses the new partition otherwise).
   */
  private async create(y: number, m: number) {
    const name = Prisma.raw(`"${partitionName(y, m)}"`);
    const next = addMonths(y, m, 1);
    const from = firstDay(y, m);
    const to = firstDay(next.y, next.m);
    await this.prisma.$transaction([
      this.prisma
        .$executeRaw`ALTER TABLE "AnalyticsEvent" DETACH PARTITION "AnalyticsEvent_default"`,
      this.prisma
        .$executeRaw`CREATE TABLE IF NOT EXISTS ${name} PARTITION OF "AnalyticsEvent" FOR VALUES FROM (${Prisma.raw(`'${from}'`)}) TO (${Prisma.raw(`'${to}'`)})`,
      this.prisma
        .$executeRaw`INSERT INTO "AnalyticsEvent" SELECT * FROM "AnalyticsEvent_default" WHERE "day" >= ${from}::date AND "day" < ${to}::date ON CONFLICT DO NOTHING`,
      this.prisma
        .$executeRaw`DELETE FROM "AnalyticsEvent_default" WHERE "day" >= ${from}::date AND "day" < ${to}::date`,
      this.prisma
        .$executeRaw`ALTER TABLE "AnalyticsEvent" ATTACH PARTITION "AnalyticsEvent_default" DEFAULT`,
    ]);
  }
}
