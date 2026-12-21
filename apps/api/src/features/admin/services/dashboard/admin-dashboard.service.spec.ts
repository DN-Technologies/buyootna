import { Test, TestingModule } from '@nestjs/testing';
import { AdminDashboardService } from './admin-dashboard.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { Prisma, Role } from '@prisma/client';
import {
  APP_REVIEW_ACCOUNT_EMAILS,
  internalAccountsWhere,
  percentChange,
} from './dashboard-metrics.rules';

describe('AdminDashboardService', () => {
  let service: AdminDashboardService;
  type Where<T> = [{ where: T }];
  type PaidWhere = { paidAt: { gte: Date; lt: Date }; identity: unknown };
  let prisma: {
    user: {
      count: jest.Mock<Promise<number>, Where<Prisma.UserWhereInput>>;
      findMany: jest.Mock;
    };
    identity: {
      count: jest.Mock<Promise<number>, Where<Prisma.IdentityWhereInput>>;
      findMany: jest.Mock;
    };
    invoice: {
      aggregate: jest.Mock<
        Promise<{ _sum: { amount: number | null } }>,
        Where<PaidWhere>
      >;
    };
    companyVerificationRequest: { findMany: jest.Mock };
    officeIdentityData: { findMany: jest.Mock };
    $queryRaw: jest.Mock<Promise<unknown[]>, [Prisma.Sql]>;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        count: jest
          .fn<Promise<number>, Where<Prisma.UserWhereInput>>()
          .mockResolvedValue(0),
        // The internal accounts
        findMany: jest.fn().mockResolvedValue([]),
      },
      identity: {
        count: jest
          .fn<Promise<number>, Where<Prisma.IdentityWhereInput>>()
          .mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      invoice: {
        aggregate: jest
          .fn<Promise<{ _sum: { amount: number | null } }>, Where<PaidWhere>>()
          .mockResolvedValue({ _sum: { amount: null } }),
      },
      companyVerificationRequest: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      officeIdentityData: { findMany: jest.fn().mockResolvedValue([]) },
      $queryRaw: jest
        .fn<Promise<unknown[]>, [Prisma.Sql]>()
        .mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminDashboardService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<AdminDashboardService>(AdminDashboardService);
  });

  // Paid between these two instants (the invoice.aggregate calls)
  const paidRanges = () =>
    prisma.invoice.aggregate.mock.calls.map(([args]) => ({
      gte: args.where.paidAt.gte.toISOString(),
      lt: args.where.paidAt.lt.toISOString(),
    }));

  describe('getDashboard', () => {
    it('computes metrics, usersByType, recent registrations, and pending verifications', async () => {
      // user.count order: total now, total at month start, individual,
      // company, office
      prisma.user.count
        .mockResolvedValueOnce(120)
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(90)
        .mockResolvedValueOnce(20)
        .mockResolvedValueOnce(10);
      // identity.count: companies on trial now, at month start
      prisma.identity.count.mockResolvedValueOnce(6).mockResolvedValueOnce(4);
      prisma.invoice.aggregate
        .mockResolvedValueOnce({ _sum: { amount: 500.1234 } })
        .mockResolvedValueOnce({ _sum: { amount: 250 } });

      prisma.identity.findMany.mockResolvedValue([
        {
          id: 'identity-company-1',
          type: 'COMPANY',
          createdAt: new Date('2026-10-12T00:00:00Z'),
          companyData: { name: 'شركة النور' },
          officeData: null,
          individualData: null,
          user: {
            id: 'u-1',
            name: 'سالم الكندري',
            email: 'salem@example.com',
            phone: null,
            role: Role.INDIVIDUAL,
            createdAt: new Date('2026-02-01T00:00:00Z'),
            activePlan: { name: 'الفضية' },
          },
        },
      ]);
      prisma.companyVerificationRequest.findMany.mockResolvedValue([
        {
          identityId: 'company-identity-1',
          identity: { companyData: { name: 'شركة الاختبار', logoUrl: null } },
        },
      ]);
      prisma.officeIdentityData.findMany.mockResolvedValue([
        { identityId: 'office-identity-1', name: 'مكتب الاختبار' },
      ]);

      const result = await service.getDashboard(
        new Date('2026-12-20T10:00:00Z'),
      );

      expect(result.metrics).toEqual({
        totalUsers: 120,
        totalUsersPrevious: 100,
        totalUsersChangePct: 20,
        companyTrials: 6,
        companyTrialsPrevious: 4,
        companyTrialsChangePct: 50,
        revenueTotal: 500.123,
        revenuePrevious: 250,
        revenueChangePct: 100,
      });
      expect(result.usersByType).toEqual({
        individual: 90,
        company: 20,
        office: 10,
      });
      expect(result.recentRegistrations).toEqual([
        {
          id: 'identity-company-1',
          userId: 'u-1',
          name: 'شركة النور',
          email: 'salem@example.com',
          accountType: 'شركة',
          planName: 'الفضية',
          createdAt: new Date('2026-10-12T00:00:00Z'),
        },
      ]);
      expect(result.pendingVerifications).toEqual([
        {
          identityId: 'company-identity-1',
          name: 'شركة الاختبار',
          type: 'شركة',
          logoUrl: null,
        },
        {
          identityId: 'office-identity-1',
          name: 'مكتب الاختبار',
          type: 'مكتب عقاري',
        },
      ]);
      expect(result.revenueByMonth).toHaveLength(12);
    });

    it('counts real company trials, not free-plan users', async () => {
      await service.getDashboard(new Date('2026-12-20T10:00:00Z'));

      const [[nowArgs], [monthStartArgs]] = prisma.identity.count.mock.calls;
      expect(nowArgs.where).toEqual({
        userId: { notIn: [] },
        type: 'COMPANY',
        companySubscriptions: {
          some: {
            kind: 'TRIAL',
            startsAt: { lte: new Date('2026-12-20T10:00:00Z') },
            endsAt: { gt: new Date('2026-12-20T10:00:00Z') },
          },
          none: {
            kind: 'PAID',
            createdAt: { lte: new Date('2026-12-20T10:00:00Z') },
            endsAt: { gt: new Date('2026-12-20T10:00:00Z') },
          },
        },
      });
      // At midnight Kuwait on the 1st
      expect(monthStartArgs.where.companySubscriptions).toMatchObject({
        some: { startsAt: { lte: new Date('2026-11-30T21:00:00Z') } },
      });
    });

    it('leaves internal accounts out of every number', async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: 'admin-1' },
        { id: 'reviewer-1' },
      ]);

      const result = await service.getDashboard(
        new Date('2026-12-20T10:00:00Z'),
      );

      const ids = ['admin-1', 'reviewer-1'];
      for (const [args] of prisma.user.count.mock.calls) {
        expect(JSON.stringify(args.where)).toContain(JSON.stringify(ids));
      }
      for (const [args] of prisma.identity.count.mock.calls) {
        expect(args.where.userId).toEqual({ notIn: ids });
      }
      for (const [args] of prisma.invoice.aggregate.mock.calls) {
        expect(args.where.identity).toEqual({ userId: { notIn: ids } });
      }
      expect(prisma.identity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: { notIn: ids } } }),
      );
      // The monthly revenue SQL gets the same list
      expect(prisma.$queryRaw.mock.calls[0][0].values).toContainEqual(ids);
      expect(result.excludedAccounts).toBe(2);
    });

    describe('Kuwait month boundaries', () => {
      it('just after midnight Kuwait on the 1st, revenue is the new month', async () => {
        // 2027-01-01 00:30 Kuwait = 2026-12-31 21:30 UTC: the server's own
        // (UTC) clock still says December
        const result = await service.getDashboard(
          new Date('2026-12-31T21:30:00Z'),
        );

        expect(paidRanges()).toEqual([
          // This month so far
          { gte: '2026-12-31T21:00:00.000Z', lt: '2026-12-31T21:30:00.000Z' },
          // The same 30 minutes of December
          { gte: '2026-11-30T21:00:00.000Z', lt: '2026-11-30T21:30:00.000Z' },
        ]);
        expect(result.revenueByMonth.at(-1)).toEqual({
          month: 'يناير',
          year: 2027,
          amount: 0,
        });
        expect(result.revenueByMonth[0]).toEqual({
          month: 'فبراير',
          year: 2026,
          amount: 0,
        });
        // Users "before this month" are counted to midnight Kuwait
        expect(prisma.user.count.mock.calls[1][0].where).toMatchObject({
          createdAt: { lt: new Date('2026-12-31T21:00:00Z') },
        });
      });

      it('just before midnight Kuwait on the last day, it is still the old month', async () => {
        // 2026-12-31 23:59 Kuwait
        const result = await service.getDashboard(
          new Date('2026-12-31T20:59:00Z'),
        );

        expect(paidRanges()[0]).toEqual({
          gte: '2026-11-30T21:00:00.000Z',
          lt: '2026-12-31T20:59:00.000Z',
        });
        // November is shorter: the comparison stops at its end
        expect(paidRanges()[1]).toEqual({
          gte: '2026-10-31T21:00:00.000Z',
          lt: '2026-11-30T21:00:00.000Z',
        });
        expect(result.revenueByMonth.at(-1)).toMatchObject({
          month: 'ديسمبر',
          year: 2026,
        });
        expect(result.period).toEqual({
          timeZone: 'Asia/Kuwait',
          weekStartsOn: 'SATURDAY',
          monthStart: new Date('2026-11-30T21:00:00Z'),
          previousMonthStart: new Date('2026-10-31T21:00:00Z'),
          previousMonthSameSpanEnd: new Date('2026-11-30T21:00:00Z'),
        });
      });

      it('puts the SQL month totals in their Kuwait months, empty months as 0', async () => {
        prisma.$queryRaw.mockResolvedValue([
          { year: 2026, month: 10, amount: 12.5 },
          { year: 2026, month: 11, amount: 0.1 + 0.2 },
        ]);

        const result = await service.getDashboard(
          new Date('2026-12-20T10:00:00Z'),
        );

        expect(result.revenueByMonth.slice(-3)).toEqual([
          { month: 'اكتوبر', year: 2026, amount: 0 },
          { month: 'نوفمبر', year: 2026, amount: 12.5 },
          { month: 'ديسمبر', year: 2026, amount: 0.3 },
        ]);
        // The window: Kuwait 2026-01-01 to 2027-01-01, as UTC text
        expect(prisma.$queryRaw.mock.calls[0][0].values).toEqual(
          expect.arrayContaining([
            '2025-12-31T21:00:00.000Z',
            '2026-12-31T21:00:00.000Z',
          ]),
        );
      });
    });

    it('gives no percentage when the comparison is 0', async () => {
      prisma.user.count
        .mockResolvedValueOnce(5) // total now
        .mockResolvedValueOnce(0); // at month start
      prisma.identity.count.mockResolvedValueOnce(0).mockResolvedValueOnce(0);
      prisma.invoice.aggregate
        .mockResolvedValueOnce({ _sum: { amount: 30 } })
        .mockResolvedValueOnce({ _sum: { amount: null } });

      const result = await service.getDashboard(
        new Date('2026-12-20T10:00:00Z'),
      );

      // Something from nothing: «جديد», not 0% or ∞
      expect(result.metrics.totalUsersChangePct).toBeNull();
      expect(result.metrics.revenueChangePct).toBeNull();
      expect(result.metrics.revenuePrevious).toBe(0);
      // Nothing either side: no change shown
      expect(result.metrics.companyTrialsChangePct).toBeNull();
      expect(result.metrics.companyTrials).toBe(0);
    });
  });
});

describe('dashboard metric rules', () => {
  it('percentChange: null for a 0 baseline, a rounded % otherwise', () => {
    expect(percentChange(5, 0)).toBeNull();
    expect(percentChange(0, 0)).toBeNull();
    expect(percentChange(0, 4)).toBe(-100);
    expect(percentChange(4, 3)).toBe(33.3);
  });

  it('internal accounts: admins, App Store review accounts, QA test numbers', () => {
    expect(internalAccountsWhere(['+9655000'])).toEqual({
      OR: [
        { isAdmin: true },
        { email: { in: APP_REVIEW_ACCOUNT_EMAILS } },
        { phone: { startsWith: '+9655000' } },
      ],
    });
    expect(APP_REVIEW_ACCOUNT_EMAILS).toEqual([
      'reviewer@buyootna.com',
      'office.reviewer@buyootna.com',
    ]);
  });
});
