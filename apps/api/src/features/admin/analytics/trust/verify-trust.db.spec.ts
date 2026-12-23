/**
 * The trust numbers and the report SLA emails against a REAL Postgres,
 * with hand-counted data. Gated behind VERIFY_TRUST_DB so ordinary
 * `pnpm test` skips it. Point it at a THROWAWAY database with the
 * migrations applied, never a real one (it truncates tables):
 *
 *   VERIFY_TRUST_DB=postgresql://postgres:test@127.0.0.1:55544/admtrust \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/analytics/trust/verify-trust.db.spec.ts
 */
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { FeatureFlagsService } from '../../../feature-flags/feature-flags.service';
import { ReportSlaService } from '../../services/moderation/report-sla.service';
import { AdminTrustService } from './admin-trust.service';

const DB_URL = process.env.VERIFY_TRUST_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

// Tuesday 2026-12-22 15:00 Kuwait. Range 12-20…12-22, before 12-17…12-19
const NOW = new Date('2026-12-22T12:00:00Z');
const RANGE = { from: '2026-12-20', to: '2026-12-22' };
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000);
const kuwaitAt = (day: string, hour: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + (hour - 3) * 3600_000);
const plusHours = (d: Date, h: number) => new Date(d.getTime() + h * 3600_000);

describeIfDb('admin trust and report SLA (real Postgres)', () => {
  let prisma: PrismaService;
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    // Only ever the throwaway database named by VERIFY_TRUST_DB
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      `TRUNCATE "Report", "CompanyVerificationRequest", "OfficeIdentityData", "AdminRoleAssignment", "Identity", "User" CASCADE;
       DELETE FROM "FeatureFlag" WHERE "key" = 'admin-v2-trust'`,
    );

    const user = async (key: string, admin = false) => {
      const u = await prisma.user.create({
        data: { password: 'x', email: `${key}@t.local`, isAdmin: admin },
      });
      ids[key] = u.id;
      return u;
    };
    const reporter = await user('reporter');
    const owner = await user('owner', true);
    const mod = await user('mod', true);
    const support = await user('support', true);
    const role = (key: string) =>
      prisma.adminRole.findUniqueOrThrow({ where: { key } });
    await prisma.adminRoleAssignment.createMany({
      data: [
        { userId: owner.id, roleId: (await role('owner')).id },
        { userId: mod.id, roleId: (await role('moderator')).id },
        // support can't resolve reports: never emailed
        { userId: support.id, roleId: (await role('support')).id },
      ],
    });

    let n = 1;
    const report = (data: object) =>
      prisma.report.create({
        data: {
          reportNumber: n++,
          targetType: 'USER',
          reason: 'محتوى مسيء',
          reporterUserId: reporter.id,
          ...data,
        },
      });
    const r1At = kuwaitAt('2026-12-21', 10);
    await report({
      createdAt: r1At,
      status: 'RESOLVED',
      resolvedAt: plusHours(r1At, 5),
    });
    const r2At = kuwaitAt('2026-12-19', 10);
    await report({
      createdAt: r2At,
      status: 'DISMISSED',
      resolvedAt: plusHours(r2At, 29),
    });
    const r3At = kuwaitAt('2026-12-18', 10);
    await report({
      createdAt: r3At,
      status: 'RESOLVED',
      resolvedAt: plusHours(r3At, 2),
    });
    ids.r4 = (await report({ createdAt: hoursAgo(13) })).id;
    ids.r5 = (
      await report({ createdAt: hoursAgo(21), assignedAdminId: mod.id })
    ).id;
    ids.r6 = (
      await report({
        createdAt: hoursAgo(30),
        targetStorySnapshot: { text: 'x' },
      })
    ).id;
    ids.r7 = (await report({ createdAt: hoursAgo(1) })).id;

    const company = await prisma.identity.create({
      data: { userId: reporter.id, type: 'COMPANY' },
    });
    const v = (
      submittedAt: Date,
      reviewedAt: Date | null,
      status: 'PENDING' | 'APPROVED',
    ) =>
      prisma.companyVerificationRequest.create({
        data: {
          identityId: company.id,
          licenseNumber: '1',
          licenseFileUrl: 'x',
          submittedAt,
          reviewedAt,
          status,
        },
      });
    await v(kuwaitAt('2026-12-20', 10), kuwaitAt('2026-12-21', 10), 'APPROVED');
    await v(hoursAgo(5), null, 'PENDING');
    await v(kuwaitAt('2026-12-18', 10), kuwaitAt('2026-12-19', 16), 'APPROVED');

    const office = await prisma.identity.create({
      data: { userId: reporter.id, type: 'OFFICE' },
    });
    await prisma.officeIdentityData.create({
      data: { identityId: office.id, name: 'مكتب', createdAt: hoursAgo(10) },
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('counts reports against the 24 hours, and the verification queues', async () => {
    const out = await new AdminTrustService(prisma).trust(RANGE, NOW);
    expect(out.reports.created).toEqual({
      current: 5,
      previous: 2,
      changePct: 150,
    });
    expect(out.reports.byKind).toEqual({
      user: 4,
      property: 0,
      review: 0,
      story: 1,
      reel: 0,
      reel_comment: 0,
    });
    // R1 (5 h) and R2 (29 h, made before the range) closed in it
    expect(out.reports.closed).toEqual({ current: 2, previous: 1 });
    expect(out.reports.medianHoursToClose).toEqual({
      current: 17,
      previous: 2,
    });
    expect(out.reports.withinSla).toEqual({ current: 0.5, previous: 1 });
    expect(out.reports.open).toEqual({
      total: 4,
      unassigned: 3,
      byAge: { under12: 1, from12: 1, from20: 1, over24: 1 },
      oldestHours: 30,
    });
    expect(out.verifications).toEqual({
      company: {
        submitted: { current: 2, previous: 1 },
        reviewed: { current: 1, previous: 1 },
        medianHoursToReview: { current: 24, previous: 30 },
        pending: 1,
        oldestPendingHours: 5,
      },
      office: { pending: 1, oldestPendingHours: 10 },
    });
  });

  it('emails nobody while the flag is off, then once per report and step', async () => {
    const sent: { to: string[]; subject: string }[] = [];
    const mail = {
      sendMail: (o: { to: string[]; subject: string }) => {
        sent.push(o);
        return Promise.resolve({ success: true });
      },
    };
    const make = () =>
      new ReportSlaService(
        prisma,
        mail as never,
        new FeatureFlagsService(prisma, {} as never),
      );

    await make().run(NOW);
    expect(sent).toEqual([]);
    expect(
      await prisma.report.count({ where: { slaWarnedAt: { not: null } } }),
    ).toBe(0);

    await prisma.featureFlag.create({
      data: { key: 'admin-v2-trust', state: 'ON' },
    });
    await make().run(NOW);
    expect(sent.map((s) => [s.to.sort(), s.subject])).toEqual([
      // R4 and R6: unassigned past 12 h (R5 is assigned, R7 is 1 h old)
      [['mod@t.local', 'owner@t.local'], 'بلاغات بلا مسؤول منذ 12 ساعة: 2'],
      // R5 and R6: open past 20 h
      [['owner@t.local'], 'تنبيه للمالك: بلاغات مفتوحة منذ 20 ساعة: 2'],
    ]);
    const marked = await prisma.report.findMany({
      where: {
        OR: [{ slaWarnedAt: { not: null } }, { slaEscalatedAt: { not: null } }],
      },
      select: { id: true, slaWarnedAt: true, slaEscalatedAt: true },
    });
    const byId = new Map(marked.map((m) => [m.id, m]));
    expect(byId.get(ids.r4)?.slaWarnedAt).not.toBeNull();
    expect(byId.get(ids.r4)?.slaEscalatedAt).toBeNull();
    expect(byId.get(ids.r5)?.slaEscalatedAt).not.toBeNull();
    expect(byId.get(ids.r6)?.slaWarnedAt).not.toBeNull();
    expect(byId.get(ids.r6)?.slaEscalatedAt).not.toBeNull();
    expect(byId.has(ids.r7)).toBe(false);

    // A second run sends nothing new; R4 crossing 20 h later escalates alone
    sent.length = 0;
    await make().run(NOW);
    expect(sent).toEqual([]);
    await make().run(new Date(NOW.getTime() + 8 * 3600_000));
    expect(sent.map((s) => s.subject)).toEqual([
      'تنبيه للمالك: بلاغات مفتوحة منذ 20 ساعة: 1',
    ]);
  });
});
