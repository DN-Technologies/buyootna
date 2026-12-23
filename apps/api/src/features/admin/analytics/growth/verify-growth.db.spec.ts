/**
 * The growth / retention SQL against a REAL Postgres, with numbers worked
 * out by hand. Gated behind VERIFY_GROWTH_DB so ordinary `pnpm test` skips
 * it. Point it at a THROWAWAY database with the migrations applied, never
 * a real one (it truncates tables):
 *
 *   VERIFY_GROWTH_DB=postgresql://postgres:test@127.0.0.1:55542/admgrow \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/analytics/growth/verify-growth.db.spec.ts
 */
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminGrowthService } from './admin-growth.service';

const DB_URL = process.env.VERIFY_GROWTH_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

// Tuesday 2026-12-22, 12:00 Kuwait; its week starts Saturday 12-19
const NOW = new Date('2026-12-22T09:00:00Z');

// A Kuwait day and wall-clock time as the UTC instant
const kuwaitAt = (day: string, hour: number, minute = 0) =>
  new Date(
    Date.parse(`${day}T00:00:00Z`) + (hour - 3) * 3600_000 + minute * 60_000,
  );

describeIfDb('admin growth and retention (real Postgres)', () => {
  let prisma: PrismaService;
  let service: AdminGrowthService;
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    // Only ever the throwaway database named by VERIFY_GROWTH_DB
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      'TRUNCATE "ActivityDay", "AccountSuspension", "SocialAccount", "Identity", "User" CASCADE',
    );
    service = new AdminGrowthService(prisma);

    const mk = async (
      key: string,
      createdAt: Date,
      extra: {
        isAdmin?: boolean;
        phone?: string;
        loginMethod?: 'EMAIL' | 'PHONE';
      } = {},
    ) => {
      const user = await prisma.user.create({
        data: {
          password: 'x',
          name: key,
          email: extra.phone ? null : `${key}@t.local`,
          phone: extra.phone ?? null,
          isAdmin: extra.isAdmin ?? false,
          loginMethod: extra.loginMethod ?? null,
          createdAt,
        },
      });
      const identity = await prisma.identity.create({
        data: { userId: user.id, type: 'INDIVIDUAL', createdAt },
      });
      ids[key] = user.id;
      return { user, identity };
    };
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

    // History starts Tuesday 12-01 (week of Saturday 11-28)
    const admin = await mk('admin', kuwaitAt('2026-11-29', 9), {
      isAdmin: true,
    });
    for (const d of ['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-21'])
      await active(admin, d);

    // Cohort 11-28: A, B, C
    const a = await mk('A', kuwaitAt('2026-11-29', 12));
    await active(a, '2026-12-01');
    await active(a, '2026-12-15');
    const b = await mk('B', kuwaitAt('2026-12-02', 12));
    await active(b, '2026-12-02');
    // Friday 23:30 Kuwait (20:30 UTC): still the week of 11-28
    await mk('C', kuwaitAt('2026-12-04', 23, 30));
    // Saturday 00:30 Kuwait (21:30 UTC on Friday): the week of 12-05
    const d = await mk('D', kuwaitAt('2026-12-05', 0, 30));
    await active(d, '2026-12-20');

    // Cohort 12-12: F, signed up with Google, in the compare window
    const f = await mk('F', kuwaitAt('2026-12-18', 15));
    await prisma.socialAccount.create({
      data: {
        userId: f.user.id,
        provider: 'GOOGLE',
        providerId: 'g-f',
        createdAt: kuwaitAt('2026-12-18', 15),
      },
    });

    // Cohort 12-19 and the growth range 12-20…12-22: E (phone), G (Apple),
    // H (email; Google linked 2 days later doesn't make it a Google signup)
    const e = await mk('E', kuwaitAt('2026-12-21', 8), {
      phone: '+96551111111',
      loginMethod: 'PHONE',
    });
    await prisma.identity.create({
      data: {
        userId: e.user.id,
        type: 'COMPANY',
        createdAt: kuwaitAt('2026-12-21', 9),
      },
    });
    const g = await mk('G', kuwaitAt('2026-12-22', 1));
    await prisma.socialAccount.create({
      data: {
        userId: g.user.id,
        provider: 'APPLE',
        providerId: 'a-g',
        createdAt: kuwaitAt('2026-12-22', 1),
      },
    });
    const h = await mk('H', kuwaitAt('2026-12-20', 10), {
      loginMethod: 'EMAIL',
    });
    await prisma.socialAccount.create({
      data: {
        userId: h.user.id,
        provider: 'GOOGLE',
        providerId: 'g-h',
        createdAt: kuwaitAt('2026-12-22', 10),
      },
    });

    // Self-suspensions in the range; the admin's stays out
    await prisma.accountSuspension.create({
      data: {
        userId: e.user.id,
        reasons: ['not_using', 'other'],
        note: 'نص حر',
        until: kuwaitAt('2026-12-28', 12),
        createdAt: kuwaitAt('2026-12-21', 20),
      },
    });
    await prisma.accountSuspension.create({
      data: {
        userId: h.user.id,
        reasons: ['technical'],
        createdAt: kuwaitAt('2026-12-20', 20),
        reactivatedAt: kuwaitAt('2026-12-21', 9),
      },
    });
    await prisma.accountSuspension.create({
      data: {
        userId: admin.user.id,
        reasons: ['temp_break'],
        createdAt: kuwaitAt('2026-12-21', 20),
      },
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('counts growth by Kuwait day, sign-up method and suspensions', async () => {
    const out = await service.growth(
      { from: '2026-12-20', to: '2026-12-22' },
      NOW,
    );
    expect(out.excludedAccounts).toBe(1);
    expect(
      out.days.map((x) => [x.day, x.newAccounts, x.newPersonas.COMPANY]),
    ).toEqual([
      ['2026-12-20', 1, 0],
      ['2026-12-21', 1, 1],
      ['2026-12-22', 1, 0],
    ]);
    expect(out.totals.newAccounts).toBe(3);
    // F (12-18) in 12-17…12-19
    expect(out.totals.previousNewAccounts).toBe(1);
    expect(out.totals.changePct).toBe(200);
    expect(out.totals.newPersonas).toEqual({
      INDIVIDUAL: 3,
      COMPANY: 1,
      OFFICE: 0,
      PROVIDER: 0,
    });
    expect(out.totals.signUpMethods).toEqual({
      phone: 1,
      email: 1,
      google: 0,
      apple: 1,
    });
    expect(out.totals.suspensions).toEqual({
      started: 2,
      accounts: 2,
      reactivated: 1,
      timed: 1,
      reasons: { temp_break: 0, not_using: 1, technical: 1, other: 1 },
    });
  });

  it('builds the cohorts and lifecycle from the first week of history', async () => {
    const out = await service.retention(NOW);
    expect(out.historyStartsOn).toBe('2026-12-01');
    expect(out.cohorts.map((c) => [c.weekStart, c.size])).toEqual([
      ['2026-11-28', 3],
      ['2026-12-05', 1],
      ['2026-12-12', 1],
      ['2026-12-19', 3],
    ]);
    const cells = (i: number, k: number) =>
      out.cohorts[i].cells.slice(0, k).map((c) => [c.active, c.state]);
    expect(cells(0, 5)).toEqual([
      [2, 'incomplete'],
      [1, 'final'],
      [1, 'final'],
      [0, 'open'],
      [null, 'future'],
    ]);
    expect(cells(1, 4)).toEqual([
      [1, 'final'],
      [1, 'final'],
      [1, 'open'],
      [null, 'future'],
    ]);
    expect(cells(2, 2)).toEqual([
      [0, 'final'],
      [0, 'open'],
    ]);
    expect(cells(3, 2)).toEqual([
      [0, 'open'],
      [null, 'future'],
    ]);
    expect(
      out.lifecycle.map((w) => [
        w.weekStart,
        w.new,
        w.returning,
        w.resurrecting,
        w.dormant,
      ]),
    ).toEqual([
      ['2026-11-28', 2, 0, 0, 0],
      ['2026-12-05', 0, 0, 0, 2],
      ['2026-12-12', 0, 0, 1, 0],
      ['2026-12-19', 0, 0, 1, 1],
    ]);
  });

  it('lists the accounts behind a cell, both sides', async () => {
    const kept = await service.cohortUsers({ week: '2026-11-28', n: 1 }, NOW);
    expect(kept.total).toBe(1);
    expect(
      kept.users.map((u) => [u.id, u.createdDay, u.lastActiveDay]),
    ).toEqual([[ids.A, '2026-11-29', '2026-12-15']]);
    const lost = await service.cohortUsers(
      { week: '2026-11-28', n: 1, active: false },
      NOW,
    );
    expect(
      lost.users.map((u) => [u.name, u.createdDay, u.lastActiveDay]),
    ).toEqual([
      ['B', '2026-12-02', '2026-12-02'],
      ['C', '2026-12-04', null],
    ]);
  });
});
