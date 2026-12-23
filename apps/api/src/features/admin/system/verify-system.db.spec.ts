/**
 * «صحة النظام» against a REAL Postgres: job runs written by the recorder,
 * a failure visible on the jobs list as soon as the run ends, minute
 * metrics flushed and read back, and the 30-day pruning. Gated behind
 * VERIFY_SYSTEM_DB; THROWAWAY database only (it truncates):
 *
 *   VERIFY_SYSTEM_DB=postgresql://postgres:test@127.0.0.1:55546/admsys \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/system/verify-system.db.spec.ts
 */
import { PrismaService } from '../../../core/prisma/prisma.service';
import { jobRunRecorder } from '../../../core/jobs/job-run.hook';
import { JobRunService } from '../../../core/jobs/job-run.service';
import { SystemMetricsService } from '../../../core/jobs/system-metrics.service';
import { requestMetrics } from '../../../core/observability/request-metrics';
import { AdminSystemService } from './admin-system.service';

const DB_URL = process.env.VERIFY_SYSTEM_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

describeIfDb('system health (real Postgres)', () => {
  let prisma: PrismaService;
  let system: AdminSystemService;

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(`TRUNCATE "JobRun", "RequestMetricMinute"`);
    const runs = new JobRunService(prisma);
    runs.onModuleInit();
    system = new AdminSystemService(prisma, {} as never);
  });

  afterAll(async () => {
    jobRunRecorder.sink = null;
    await prisma?.$disconnect();
  });

  it('shows a failed run on the jobs list the moment it ends', async () => {
    await jobRunRecorder.track('Demo.ok', () => 12);
    await expect(
      jobRunRecorder.track('Demo.broken', () => {
        throw new TypeError('cannot read x of undefined');
      }),
    ).rejects.toThrow();
    jobRunRecorder.known.set('Demo.never', {
      job: 'Demo.never',
      cron: '0 3 * * *',
      timeZone: 'Asia/Kuwait',
    });

    const { jobs } = await system.jobs();
    const byName = new Map(jobs.map((j) => [j.job, j]));
    expect(jobs[0].job).toBe('Demo.broken');
    expect(byName.get('Demo.broken')).toMatchObject({
      state: 'failed',
      runs24h: 1,
      failures24h: 1,
      lastFailure: {
        status: 'FAILED',
        error: 'TypeError: cannot read x of undefined',
      },
    });
    expect(byName.get('Demo.ok')).toMatchObject({
      state: 'ok',
      lastRun: { status: 'OK', rowsAffected: 12 },
      lastFailure: null,
    });
    expect(byName.get('Demo.ok')?.lastRun?.durationMs).toBeGreaterThanOrEqual(
      0,
    );
    expect(byName.get('Demo.never')).toMatchObject({
      state: 'never',
      scheduled: true,
      cron: '0 3 * * *',
      lastRun: null,
    });

    // A later good run clears the red state but keeps the last failure
    await jobRunRecorder.track('Demo.broken', () => undefined);
    const again = (await system.jobs()).jobs.find(
      (j) => j.job === 'Demo.broken',
    );
    expect(again).toMatchObject({ state: 'ok', runs24h: 2, failures24h: 1 });
    expect(again?.lastFailure?.status).toBe('FAILED');
    expect(
      (await system.runs('Demo.broken')).runs.map((r) => r.status),
    ).toEqual(['OK', 'FAILED']);

    // A RUNNING row from 7 hours ago (restart mid-run) is stuck
    await prisma.jobRun.create({
      data: {
        job: 'Demo.stuck',
        startedAt: new Date(Date.now() - 7 * 3600_000),
      },
    });
    expect(
      (await system.jobs()).jobs.find((j) => j.job === 'Demo.stuck')?.state,
    ).toBe('stuck');
  });

  it('flushes finished minutes and reads traffic back', async () => {
    const metrics = new SystemMetricsService(prisma);
    requestMetrics.clearForTests();
    const now = Date.now();
    const m0 = Math.floor(now / 60_000) * 60_000 - 3 * 60_000;
    requestMetrics.record('GET /properties', 200, 40, m0 + 1_000);
    requestMetrics.record('GET /properties', 200, 60, m0 + 2_000);
    requestMetrics.record('POST /payments', 500, 900, m0 + 3_000);
    requestMetrics.record('GET /properties', 404, 10, m0 + 61_000);

    expect(await metrics.flushMinutes(now)).toBe(5);
    expect(await metrics.flushMinutes(now)).toBe(0);

    const t = await system.traffic(24);
    expect(t.totals).toEqual({
      requests: 4,
      errors4xx: 1,
      errors5xx: 1,
      minutesWithTraffic: 2,
    });
    expect(t.series.reduce((s, p) => s + p.requests, 0)).toBe(4);
    expect(t.failingRoutes[0]).toMatchObject({
      route: 'POST /payments',
      errors5xx: 1,
    });
    expect(t.slowestRoutes[0]).toMatchObject({
      route: 'POST /payments',
      p95Ms: 900,
    });
    await expect(system.traffic(0)).rejects.toThrow();
  });

  it('prunes history older than 30 days', async () => {
    const old = new Date(Date.now() - 31 * 24 * 3600_000);
    await prisma.jobRun.create({
      data: { job: 'Demo.old', startedAt: old, status: 'OK' },
    });
    await prisma.requestMetricMinute.create({
      data: { minute: old, route: '', requests: 1, errors4xx: 0, errors5xx: 0 },
    });
    expect(await new SystemMetricsService(prisma).pruneHistory()).toBe(2);
    expect(await prisma.jobRun.count({ where: { job: 'Demo.old' } })).toBe(0);
    expect(await prisma.jobRun.count()).toBeGreaterThan(0);
  });
});
