/**
 * The overview's SQL against a REAL Postgres (rollup job + endpoint), with
 * numbers worked out by hand. Gated behind VERIFY_OVERVIEW_DB so ordinary
 * `pnpm test` skips it. Point it at a THROWAWAY database with the
 * migrations applied, never a real one:
 *
 *   VERIFY_OVERVIEW_DB=postgresql://postgres:test@127.0.0.1:55541/admov \
 *     DATABASE_URL=postgresql://postgres:test@127.0.0.1:55541/admov \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/analytics/overview/verify-overview.db.spec.ts
 */
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { addDays, kuwaitDay } from '../../../analytics/activity/kuwait-day';
import { AdminOverviewService } from './admin-overview.service';
import { MetricRollupService } from './metric-rollup.service';
import { weekStartOf } from './overview-metrics';

const DB_URL = process.env.VERIFY_OVERVIEW_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

// A Kuwait day and wall-clock hour as the UTC instant
const kuwaitAt = (day: string, hour: number, minute = 0) =>
  new Date(
    Date.parse(`${day}T00:00:00Z`) + (hour - 3) * 3600_000 + minute * 60_000,
  );

describeIfDb('admin overview (real Postgres)', () => {
  let prisma: PrismaService;
  const now = new Date();
  const today = kuwaitDay(now);
  const yesterday = addDays(today, -1);
  const day = (n: number) => addDays(today, -n);

  beforeAll(async () => {
    // Only ever the throwaway database named by VERIFY_OVERVIEW_DB
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      'TRUNCATE "MetricDaily", "ActivityDay", "Message", "Conversation", "Invoice", "Report", "CompanyVerificationRequest", "Property", "Identity", "User" CASCADE',
    );

    const old = kuwaitAt(day(40), 12);
    const mk = async (key: string, createdAt: Date, isAdmin = false) => {
      const user = await prisma.user.create({
        data: { password: 'x', email: `${key}@t.local`, isAdmin, createdAt },
      });
      const identity = await prisma.identity.create({
        data: { userId: user.id, type: 'INDIVIDUAL', createdAt },
      });
      return { user, identity };
    };
    const admin = await mk('admin', old, true);
    const u1 = await mk('u1', old);
    const u2 = await mk('u2', old);
    const u3 = await mk('u3', old);
    // Created yesterday at 23:30 Kuwait (20:30 UTC): yesterday's, not today's
    const u4 = await mk('u4', kuwaitAt(yesterday, 23, 30));
    const company = await prisma.identity.create({
      data: { userId: u2.user.id, type: 'COMPANY' },
    });

    const active = async (
      who: { user: { id: string }; identity: { id: string } },
      d: string,
    ) =>
      prisma.activityDay.create({
        data: {
          day: new Date(`${d}T00:00:00Z`),
          identityId: who.identity.id,
          userId: who.user.id,
          identityType: 'INDIVIDUAL',
          firstAt: kuwaitAt(d, 10),
          lastAt: kuwaitAt(d, 11),
        },
      });
    for (let n = 1; n <= 35; n++) {
      await active(u1, day(n));
      await active(admin, day(n));
    }
    for (let n = 8; n <= 14; n++) await active(u2, day(n));
    await active(u3, day(20));
    await active(u3, day(3));
    await active(u4, yesterday);

    const invoice = (
      no: string,
      identityId: string,
      amount: number,
      paidAt: Date,
      extra: Record<string, unknown> = {},
    ) =>
      prisma.invoice.create({
        data: {
          invoiceNo: no,
          planName: 'x',
          amount,
          status: 'PAID',
          paidAt,
          identityId,
          ...extra,
        },
      });
    await invoice('I1', u1.identity.id, 10, kuwaitAt(yesterday, 23, 30), {
      planId: 'plan-1',
    });
    // 00:30 Kuwait today: today's, so not in any complete day yet
    await invoice('I2', u1.identity.id, 7, kuwaitAt(today, 0, 30), {
      planId: 'plan-1',
    });
    await invoice('I3', u1.identity.id, 5, kuwaitAt(day(2), 9), {
      featureDays: 7,
    });
    await invoice('I4', u1.identity.id, 1.234, kuwaitAt(day(2), 10));
    await invoice('I5', admin.identity.id, 100, kuwaitAt(yesterday, 12), {
      planId: 'plan-1',
    });
    await prisma.invoice.create({
      data: {
        invoiceNo: 'I6',
        planName: 'x',
        amount: 50,
        status: 'PENDING',
        identityId: u1.identity.id,
      },
    });

    const chat = async (startedBy: string, at: Date, withMessage: boolean) => {
      const c = await prisma.conversation.create({
        data: { startedByIdentityId: startedBy, createdAt: at },
      });
      if (withMessage)
        await prisma.message.create({
          data: { conversationId: c.id, content: 'hi' } as never,
        });
    };
    await chat(u1.identity.id, kuwaitAt(yesterday, 15), true);
    await chat(u1.identity.id, kuwaitAt(yesterday, 16), false);
    await chat(admin.identity.id, kuwaitAt(yesterday, 17), true);

    let ref = 1;
    const ad = (
      identityId: string,
      status: 'ACTIVE' | 'DRAFT',
      isHidden = false,
    ) =>
      prisma.property.create({
        data: {
          referenceNumber: ref++,
          type: 'SALE',
          category: 'COMMERCIAL',
          location: 'x',
          description: 'x',
          status,
          isHidden,
          identityId,
        } as never,
      });
    await ad(u1.identity.id, 'ACTIVE');
    await ad(u1.identity.id, 'ACTIVE');
    await ad(u1.identity.id, 'ACTIVE', true);
    await ad(u1.identity.id, 'DRAFT');
    await ad(admin.identity.id, 'ACTIVE');

    await prisma.report.create({
      data: {
        reportNumber: 1,
        targetType: 'USER',
        reason: 'x',
        reporterUserId: u1.user.id,
        createdAt: new Date(now.getTime() - 13 * 3600_000),
      } as never,
    });
    await prisma.report.create({
      data: {
        reportNumber: 2,
        targetType: 'USER',
        reason: 'x',
        reporterUserId: u1.user.id,
        createdAt: new Date(now.getTime() - 3600_000),
      } as never,
    });
    await prisma.companyVerificationRequest.create({
      data: {
        identityId: company.id,
        licenseNumber: '12345',
        licenseFileUrl: 'x',
      } as never,
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  const value = async (metric: string, d: string, dimValue = '') =>
    (
      await prisma.metricDaily.findFirst({
        where: { metric, day: new Date(`${d}T00:00:00Z`), dimValue },
      })
    )?.value;

  it('rolls up the days by hand-counted numbers, admins out, Kuwait midnight respected', async () => {
    await new MetricRollupService(prisma).run(now);
    expect(await value('accounts.new', yesterday)).toBe(1);
    expect(await value('accounts.new', day(2))).toBe(0);
    // u1 and u4 (the admin is active too, and left out)
    expect(await value('activity.dau', yesterday)).toBe(2);
    // u1, u2, u3, u4 in the 28 days to yesterday
    expect(await value('activity.mau', yesterday)).toBe(4);
    // 35 days of history: MAU only from its 28th day
    expect(await value('activity.mau', day(35))).toBeUndefined();
    expect(await value('activity.mau', day(8))).toBe(3);
    expect(await value('revenue', yesterday, 'plan')).toBe(10);
    expect(await value('revenue', day(2), 'feature')).toBe(5);
    expect(await value('revenue', day(2), 'other')).toBe(1.234);
    expect(await value('revenue', yesterday, 'other')).toBe(0);
    expect(await value('conversations.started', yesterday)).toBe(1);
    expect(await value('listings.live', yesterday)).toBe(2);
    // 400 days filled
    expect(
      await prisma.metricDaily.count({ where: { metric: 'accounts.new' } }),
    ).toBe(400);
  });

  it('gives the same numbers when run again (no duplicates)', async () => {
    const before = await prisma.metricDaily.count();
    await new MetricRollupService(prisma).run(now);
    expect(await prisma.metricDaily.count()).toBe(before);
    expect(await value('activity.dau', yesterday)).toBe(2);
  });

  it('answers the overview from the rollups', async () => {
    const o = await new AdminOverviewService(prisma).overview({}, now);
    const k = Object.fromEntries(o.kpis.map((x) => [x.key, x]));
    expect(o.to).toBe(yesterday);
    expect(o.rollup).toMatchObject({
      lastDay: yesterday,
      missingDays: [],
      activityHistoryStartsOn: day(35),
    });
    // u1–u3 were created 40 days ago: inside the compare period (56–29 days back)
    expect(k.newAccounts).toMatchObject({
      value: 1,
      previous: 3,
      changePct: -66.7,
    });
    // No revenue before: no honest % (the portal shows «جديد»)
    expect(k.revenue.changePct).toBeNull();
    expect(k.revenue).toMatchObject({ value: 16.234, previous: 0 });
    expect(k.mau.value).toBe(4);
    expect(k.listingsLive.value).toBe(2);
    expect(k.conversationsStarted.value).toBe(1);
    expect(
      o.attention.find((a) => a.key === 'verifications.pending')?.count,
    ).toBe(1);
    expect(o.attention.find((a) => a.key === 'reports.waiting12h')?.count).toBe(
      1,
    );
    expect(o.activeUsers.dau[o.activeUsers.dau.length - 1]).toBe(2);
    const month = o.revenueByProduct[o.revenueByProduct.length - 1];
    expect(month.month).toBe(yesterday.slice(0, 7));
    expect(o.revenueByProduct).toHaveLength(12);
    expect(o.excludedAccounts).toBe(1);

    // Lifecycle: u4 is new in yesterday's week; u2 goes dormant the week after its last
    const weeks = new Map(o.lifecycle.map((w) => [w.weekStart, w]));
    expect(weeks.get(weekStartOf(yesterday))?.new).toBe(1);
    const u2Last = weekStartOf(day(8));
    expect(weeks.get(addDays(u2Last, 7))?.dormant).toBeGreaterThanOrEqual(1);
    for (const w of o.lifecycle)
      expect(w.new + w.returning + w.resurrecting).toBeGreaterThanOrEqual(0);
  });
});
