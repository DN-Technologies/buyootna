/**
 * «التنبيهات» against a REAL Postgres: each rule fires from real rows, an
 * event stays one event while the problem lasts, closes when it clears,
 * the Owners get one email per new event, nothing happens while no admin
 * has the flag, and the 180-day pruning. Gated behind VERIFY_ALERTS_DB;
 * THROWAWAY database only (it truncates):
 *
 *   VERIFY_ALERTS_DB=postgresql://postgres:test@127.0.0.1:55548/admalert \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/alerts/verify-alerts.db.spec.ts
 */
import { PrismaService } from '../../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import { AdminAlertsEvaluatorService } from './admin-alerts-evaluator.service';
import { AdminAlertsService } from './admin-alerts.service';

const DB_URL = process.env.VERIFY_ALERTS_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

const HOUR = 3600_000;
const OWNER = 'a1000000-0000-4000-8000-000000000001';
const SUPPORT = 'a1000000-0000-4000-8000-000000000002';
const CUSTOMER = 'a1000000-0000-4000-8000-000000000003';

describeIfDb('alert centre (real Postgres)', () => {
  let prisma: PrismaService;
  let evaluator: AdminAlertsEvaluatorService;
  let alerts: AdminAlertsService;
  const sendMail = jest.fn<
    Promise<{ success: boolean }>,
    [{ to: string[]; subject: string; html: string }]
  >(() => Promise.resolve({ success: true }));
  let flagOn = true;
  const now = new Date();

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      `TRUNCATE "AdminAlertEvent", "AdminAlertRule", "JobRun", "RequestMetricMinute", "Report", "User" CASCADE`,
    );
    const owner = await prisma.adminRole.findUniqueOrThrow({
      where: { key: 'owner' },
    });
    const support = await prisma.adminRole.findUniqueOrThrow({
      where: { key: 'support' },
    });
    await prisma.user.createMany({
      data: [
        {
          id: OWNER,
          password: 'x',
          isAdmin: true,
          email: 'owner@t.local',
          name: 'Owner',
        },
        {
          id: SUPPORT,
          password: 'x',
          isAdmin: true,
          email: 'support@t.local',
          name: 'Support',
        },
        // A real sign-up just now (moved back in the «no sign-ups» test)
        { id: CUSTOMER, password: 'x', name: 'Customer' },
      ],
    });
    await prisma.adminRoleAssignment.createMany({
      data: [
        { userId: OWNER, roleId: owner.id },
        { userId: SUPPORT, roleId: support.id },
      ],
    });
    const audit = new AdminAuditLogService(prisma);
    const flags = { isEnabled: () => Promise.resolve(flagOn) };
    evaluator = new AdminAlertsEvaluatorService(
      prisma,
      { sendMail } as never,
      flags as never,
      audit,
    );
    alerts = new AdminAlertsService(prisma, audit);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  const openEvents = () =>
    prisma.adminAlertEvent.findMany({
      where: { resolvedAt: null },
      orderBy: [{ ruleKey: 'asc' }, { subject: 'asc' }],
    });

  it('does nothing while no admin has the flag', async () => {
    flagOn = false;
    await expect(evaluator.run(now)).resolves.toMatchObject({ skipped: true });
    expect(await prisma.adminAlertEvent.count()).toBe(0);
    flagOn = true;
  });

  it('fires each rule from real rows and emails the Owner once', async () => {
    await prisma.report.createMany({
      data: [
        {
          reportNumber: 1,
          targetType: 'USER',
          reason: 'spam',
          reporterUserId: CUSTOMER,
          createdAt: new Date(now.getTime() - 26 * HOUR),
        },
        {
          reportNumber: 2,
          targetType: 'USER',
          reason: 'spam',
          reporterUserId: CUSTOMER,
          createdAt: new Date(now.getTime() - 21 * HOUR),
        },
        // Not old enough
        {
          reportNumber: 3,
          targetType: 'USER',
          reason: 'spam',
          reporterUserId: CUSTOMER,
          createdAt: new Date(now.getTime() - 2 * HOUR),
        },
        // Old but closed
        {
          reportNumber: 4,
          targetType: 'USER',
          reason: 'spam',
          reporterUserId: CUSTOMER,
          status: 'RESOLVED',
          createdAt: new Date(now.getTime() - 40 * HOUR),
        },
      ],
    });
    const run = (job: string, minutesAgo: number, status: 'OK' | 'FAILED') => ({
      job,
      startedAt: new Date(now.getTime() - minutesAgo * 60_000),
      finishedAt: new Date(now.getTime() - minutesAgo * 60_000 + 1000),
      status,
      error: status === 'FAILED' ? `${job} broke` : null,
    });
    await prisma.jobRun.createMany({
      data: [
        run('Broken.run', 10, 'FAILED'),
        run('Broken.run', 20, 'FAILED'),
        run('Broken.run', 30, 'OK'),
        // Failed once, then fine
        run('Flaky.run', 10, 'OK'),
        run('Flaky.run', 20, 'FAILED'),
        // Only one run, failed: not twice yet
        run('Once.run', 10, 'FAILED'),
      ],
    });
    const minute = Math.floor(now.getTime() / 60_000) * 60_000;
    await prisma.requestMetricMinute.createMany({
      // 1 in 20 failing, from 10 minutes before now to 30 after: the later
      // runs (now + 5…20 minutes) still see a full window
      data: Array.from({ length: 40 }, (_, i) => ({
        minute: new Date(minute + (30 - i - 1) * 60_000),
        route: '',
        requests: 20,
        errors4xx: 0,
        errors5xx: 1,
      })),
    });

    const summary = await evaluator.run(now);
    expect(summary).toMatchObject({
      skipped: false,
      fired: 3,
      resolved: 0,
      emailed: 3,
    });
    const open = await openEvents();
    expect(open.map((e) => [e.ruleKey, e.subject, e.value])).toEqual([
      ['errors_5xx', '', 5],
      ['job_failed_twice', 'Broken.run', 2],
      ['reports_overdue', '', 2],
    ]);
    expect(open.find((e) => e.ruleKey === 'reports_overdue')?.detail).toEqual({
      reports: ['RP-1', 'RP-2'],
      oldestHours: 26,
    });
    // signups_zero didn't fire: a customer joined just now
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0].to).toEqual(['owner@t.local']);
    expect(sendMail.mock.calls[0][0].subject).toBe('تنبيهات جديدة: 3');
  });

  it('keeps one event while it lasts, without a second email', async () => {
    const summary = await evaluator.run(new Date(now.getTime() + 5 * 60_000));
    expect(summary).toMatchObject({ fired: 0, resolved: 0, emailed: 0 });
    expect(await prisma.adminAlertEvent.count()).toBe(3);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it('closes an event when the problem clears', async () => {
    await prisma.report.updateMany({ data: { status: 'RESOLVED' } });
    await prisma.jobRun.create({
      data: {
        job: 'Broken.run',
        startedAt: new Date(now.getTime() - 60_000),
        status: 'OK',
      },
    });
    const summary = await evaluator.run(new Date(now.getTime() + 10 * 60_000));
    expect(summary).toMatchObject({ resolved: 2 });
    expect((await openEvents()).map((e) => e.ruleKey)).toEqual(['errors_5xx']);
  });

  it('fires «no sign-ups» when only internal accounts joined', async () => {
    // The admins joined just now but are internal; the one real account
    // joined 3 days ago
    await prisma.user.update({
      where: { id: CUSTOMER },
      data: { createdAt: new Date(now.getTime() - 72 * HOUR) },
    });
    await evaluator.run(new Date(now.getTime() + 15 * 60_000));
    const ev = (await openEvents()).find((e) => e.ruleKey === 'signups_zero');
    expect(ev).toBeDefined();
    expect((ev?.detail as { lastSignupAt: string }).lastSignupAt).toBe(
      new Date(now.getTime() - 72 * HOUR).toISOString(),
    );
  });

  it('turning a rule off closes its events; changes and acks are audited', async () => {
    await alerts.updateRule('errors_5xx', { enabled: false }, OWNER);
    await evaluator.run(new Date(now.getTime() + 20 * 60_000));
    expect((await openEvents()).map((e) => e.ruleKey)).toEqual([
      'signups_zero',
    ]);

    const { rules } = await alerts.rules();
    expect(rules.find((r) => r.key === 'errors_5xx')).toMatchObject({
      enabled: false,
      threshold: 2,
    });
    expect(rules.find((r) => r.key === 'payment_failures')).toMatchObject({
      enabled: false,
      available: false,
    });

    const [ev] = await openEvents();
    await alerts.acknowledge(ev.id, SUPPORT);
    await expect(alerts.acknowledge(ev.id, OWNER)).rejects.toThrow(
      'تم الاطلاع عليه من قبل',
    );
    const page = await alerts.events({ state: 'open' });
    expect(page.data[0]).toMatchObject({
      ackBy: { id: SUPPORT, name: 'Support' },
    });

    const audit = await prisma.adminAuditEvent.findMany({
      // The log is append-only: earlier runs of this spec are still in it
      where: {
        action: {
          in: ['ADMIN_ALERT_RULE_CHANGED', 'ADMIN_ALERT_ACKNOWLEDGED'],
        },
        at: { gte: now },
      },
      orderBy: { seq: 'asc' },
    });
    expect(audit.map((a) => a.action)).toEqual([
      'ADMIN_ALERT_RULE_CHANGED',
      'ADMIN_ALERT_ACKNOWLEDGED',
    ]);
    await expect(
      alerts.updateRule('errors_5xx', { threshold: 500 }, OWNER),
    ).rejects.toThrow();
  });

  it('deletes resolved events after 180 days, never open ones', async () => {
    const old = new Date(now.getTime() - 200 * 24 * HOUR);
    await prisma.adminAlertEvent.updateMany({
      where: { resolvedAt: { not: null } },
      data: { resolvedAt: old },
    });
    const before = await prisma.adminAlertEvent.count();
    const removed = await evaluator.prune(now);
    expect(removed).toBe(3);
    expect(await prisma.adminAlertEvent.count()).toBe(before - 3);
    expect(
      await prisma.adminAlertEvent.count({ where: { resolvedAt: null } }),
    ).toBe(1);
  });
});
