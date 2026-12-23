import { BadRequestException, Injectable } from '@nestjs/common';
import { JobRun, Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { jobRunRecorder } from '../../../core/jobs/job-run.hook';
import { requestMetrics } from '../../../core/observability/request-metrics';
import { TestingHealthService } from '../../testing-portal/testing-health.service';

const HOUR_MS = 3600_000;
export const TRAFFIC_MAX_HOURS = 24 * 7;
const ROUTE_LIMIT = 10;
const RUNS_LIMIT = 50;
// A RUNNING row older than this never finished (the API restarted mid-run)
const STUCK_MS = 6 * HOUR_MS;

export type JobState = 'ok' | 'failed' | 'running' | 'stuck' | 'never';

export interface JobSummary {
  job: string;
  cron: string | null;
  timeZone: string | null;
  // Registered in this API process (false: only in the history)
  scheduled: boolean;
  state: JobState;
  lastRun: RunRow | null;
  lastFailure: RunRow | null;
  runs24h: number;
  failures24h: number;
  avgMs24h: number | null;
}

export interface RunRow {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  status: JobRun['status'];
  rowsAffected: number | null;
  error: string | null;
}

// Columns hold UTC wall time (timestamp without time zone)
const utc = (d: Date) =>
  Prisma.sql`(${d.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;

const runRow = (r: JobRun): RunRow => ({
  id: r.id,
  startedAt: r.startedAt.toISOString(),
  finishedAt: r.finishedAt?.toISOString() ?? null,
  durationMs: r.durationMs,
  status: r.status,
  rowsAffected: r.rowsAffected,
  error: r.error,
});

/** «صحة النظام» (super-admin plan P1-6). Read only. */
@Injectable()
export class AdminSystemService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly health: TestingHealthService,
  ) {}

  /** The testing portal's checks: DB, migrations, storage, email, SMS, process, web apps. */
  checks() {
    return this.health.check();
  }

  async jobs(
    now = new Date(),
  ): Promise<{ checkedAt: string; jobs: JobSummary[] }> {
    const since = new Date(now.getTime() - 24 * HOUR_MS);
    const [stats, latest, failures] = await Promise.all([
      this.prisma.$queryRaw<
        { job: string; runs: bigint; failures: bigint; avg: number | null }[]
      >`
        SELECT "job", count(*) AS runs,
          count(*) FILTER (WHERE "status" = 'FAILED') AS failures,
          avg("durationMs") FILTER (WHERE "status" <> 'RUNNING') AS avg
        FROM "JobRun" WHERE "startedAt" >= ${utc(since)}
        GROUP BY 1`,
      // The newest run, and the newest failure, of every job in the history
      this.prisma.$queryRaw<JobRun[]>`
        SELECT DISTINCT ON ("job") * FROM "JobRun"
        ORDER BY "job", "startedAt" DESC`,
      this.prisma.$queryRaw<JobRun[]>`
        SELECT DISTINCT ON ("job") * FROM "JobRun" WHERE "status" = 'FAILED'
        ORDER BY "job", "startedAt" DESC`,
    ]);
    const names = new Set([
      ...jobRunRecorder.known.keys(),
      ...latest.map((r) => r.job),
    ]);
    const jobs = [...names].map((job): JobSummary => {
      const known = jobRunRecorder.known.get(job);
      const last = latest.find((r) => r.job === job) ?? null;
      const fail = failures.find((r) => r.job === job) ?? null;
      const s = stats.find((r) => r.job === job);
      let state: JobState = 'never';
      if (last?.status === 'FAILED') state = 'failed';
      else if (last?.status === 'OK') state = 'ok';
      else if (last?.status === 'RUNNING')
        state =
          now.getTime() - last.startedAt.getTime() > STUCK_MS
            ? 'stuck'
            : 'running';
      return {
        job,
        cron: known?.cron ?? null,
        timeZone: known?.timeZone ?? null,
        scheduled: !!known,
        state,
        lastRun: last ? runRow(last) : null,
        lastFailure: fail ? runRow(fail) : null,
        runs24h: Number(s?.runs ?? 0),
        failures24h: Number(s?.failures ?? 0),
        avgMs24h:
          s?.avg === null || s?.avg === undefined
            ? null
            : Math.round(Number(s.avg)),
      };
    });
    // Failing first, then stuck, running, never, ok; then by name
    const rank: Record<JobState, number> = {
      failed: 0,
      stuck: 1,
      running: 2,
      never: 3,
      ok: 4,
    };
    jobs.sort(
      (a, b) => rank[a.state] - rank[b.state] || a.job.localeCompare(b.job),
    );
    return { checkedAt: now.toISOString(), jobs };
  }

  async runs(job: string): Promise<{ job: string; runs: RunRow[] }> {
    const rows = await this.prisma.jobRun.findMany({
      where: { job },
      orderBy: { startedAt: 'desc' },
      take: RUNS_LIMIT,
    });
    return { job, runs: rows.map(runRow) };
  }

  async traffic(hoursParam: number | undefined, now = new Date()) {
    const hours = hoursParam ?? 24;
    if (!Number.isInteger(hours) || hours < 1 || hours > TRAFFIC_MAX_HOURS)
      throw new BadRequestException(`hours: من 1 إلى ${TRAFFIC_MAX_HOURS}`);
    const since = new Date(now.getTime() - hours * HOUR_MS);
    // ~150 points whatever the window: 10 minutes for a day
    const bucketMinutes = Math.max(1, Math.round((hours * 60) / 144));
    const bucket = Prisma.raw(`'${bucketMinutes} minutes'`);
    const [series, routes, totals] = await Promise.all([
      this.prisma.$queryRaw<
        {
          at: Date;
          requests: bigint;
          e4: bigint;
          e5: bigint;
          p95: number | null;
        }[]
      >`
        SELECT date_bin(${bucket}::interval, "minute", TIMESTAMP '2000-01-01') AS at,
          sum("requests") AS requests, sum("errors4xx") AS e4, sum("errors5xx") AS e5,
          max("p95Ms") AS p95
        FROM "RequestMetricMinute"
        WHERE "route" = '' AND "minute" >= ${utc(since)}
        GROUP BY 1 ORDER BY 1`,
      this.prisma.$queryRaw<
        {
          route: string;
          requests: bigint;
          e4: bigint;
          e5: bigint;
          p95: number | null;
          p50: number | null;
        }[]
      >`
        SELECT "route", sum("requests") AS requests, sum("errors4xx") AS e4,
          sum("errors5xx") AS e5,
          sum("p95Ms"::bigint * "requests") / nullif(sum("requests") FILTER (WHERE "p95Ms" IS NOT NULL), 0) AS p95,
          sum("p50Ms"::bigint * "requests") / nullif(sum("requests") FILTER (WHERE "p50Ms" IS NOT NULL), 0) AS p50
        FROM "RequestMetricMinute"
        WHERE "route" <> '' AND "minute" >= ${utc(since)}
        GROUP BY 1`,
      this.prisma.$queryRaw<
        { requests: bigint; e4: bigint; e5: bigint; minutes: bigint }[]
      >`
        SELECT coalesce(sum("requests"), 0) AS requests, coalesce(sum("errors4xx"), 0) AS e4,
          coalesce(sum("errors5xx"), 0) AS e5, count(*) AS minutes
        FROM "RequestMetricMinute" WHERE "route" = '' AND "minute" >= ${utc(since)}`,
    ]);
    const rows = routes.map((r) => ({
      route: r.route,
      requests: Number(r.requests),
      errors4xx: Number(r.e4),
      errors5xx: Number(r.e5),
      p50Ms: r.p50 === null ? null : Math.round(Number(r.p50)),
      p95Ms: r.p95 === null ? null : Math.round(Number(r.p95)),
    }));
    const live = requestMetrics.snapshot(60, now.getTime());
    return {
      hours,
      bucketMinutes,
      since: since.toISOString(),
      totals: {
        requests: Number(totals[0]?.requests ?? 0),
        errors4xx: Number(totals[0]?.e4 ?? 0),
        errors5xx: Number(totals[0]?.e5 ?? 0),
        // Minutes with at least one request stored
        minutesWithTraffic: Number(totals[0]?.minutes ?? 0),
      },
      // The last 60 minutes in this process, exact percentiles
      lastHour: live.totals,
      series: series.map((s) => ({
        at: s.at.toISOString(),
        requests: Number(s.requests),
        errors4xx: Number(s.e4),
        errors5xx: Number(s.e5),
        p95Ms: s.p95 === null ? null : Number(s.p95),
      })),
      slowestRoutes: rows
        .filter((r) => r.p95Ms !== null)
        .sort((a, b) => (b.p95Ms ?? 0) - (a.p95Ms ?? 0))
        .slice(0, ROUTE_LIMIT),
      failingRoutes: rows
        .filter((r) => r.errors5xx + r.errors4xx > 0)
        .sort((a, b) => b.errors5xx - a.errors5xx || b.errors4xx - a.errors4xx)
        .slice(0, ROUTE_LIMIT),
    };
  }
}
