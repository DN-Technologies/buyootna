import { Injectable } from '@nestjs/common';
import {
  ApprovalStatus,
  IdentityType,
  InvoiceStatus,
  Prisma,
  Role,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  KUWAIT_TIME_ZONE,
  WEEK_START_NAME,
  kuwaitMonthStart,
  kuwaitYearMonth,
} from '../../../../core/utils/kuwait-calendar';
import { hasAccountType } from '../users/account-type.util';
import {
  internalAccountsWhere,
  percentChange,
  roundKwd,
} from './dashboard-metrics.rules';

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'ابريل',
  'مايو',
  'يونيو',
  'يوليو',
  'اغسطس',
  'سبتمبر',
  'اكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const REVENUE_MONTHS = 12;

interface RevenueMonthRow {
  year: number;
  month: number;
  amount: number;
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(now = new Date()) {
    // Kuwait months, not the server's clock
    const monthStart = kuwaitMonthStart(now);
    const previousMonthStart = kuwaitMonthStart(now, 1);
    // Month to date against the same stretch of last month (capped at its
    // end), not the whole of last month: on the 3rd, a full month always
    // looks like a fall
    const previousMonthSameSpanEnd = new Date(
      Math.min(
        previousMonthStart.getTime() + (now.getTime() - monthStart.getTime()),
        monthStart.getTime(),
      ),
    );

    const internal = await this.prisma.user.findMany({
      where: internalAccountsWhere(),
      select: { id: true },
    });
    const internalIds = internal.map((u) => u.id);
    const realUser: Prisma.UserWhereInput = { id: { notIn: internalIds } };
    const realIdentity = { userId: { notIn: internalIds } };

    const [
      totalUsersNow,
      totalUsersAtMonthStart,
      companyTrialsNow,
      companyTrialsAtMonthStart,
      revenueThisMonthAgg,
      revenuePreviousAgg,
      countIndividual,
      countCompany,
      countOffice,
      recentUsers,
      pendingCompanies,
      pendingOffices,
      revenueByMonthRows,
    ] = await Promise.all([
      this.prisma.user.count({ where: realUser }),
      this.prisma.user.count({
        where: { ...realUser, createdAt: { lt: monthStart } },
      }),
      this.prisma.identity.count({
        where: { ...realIdentity, ...companyOnTrialAt(now) },
      }),
      this.prisma.identity.count({
        where: { ...realIdentity, ...companyOnTrialAt(monthStart) },
      }),
      this.prisma.invoice.aggregate({
        where: {
          status: InvoiceStatus.PAID,
          paidAt: { gte: monthStart, lt: now },
          identity: realIdentity,
        },
        _sum: { amount: true },
      }),
      this.prisma.invoice.aggregate({
        where: {
          status: InvoiceStatus.PAID,
          paidAt: { gte: previousMonthStart, lt: previousMonthSameSpanEnd },
          identity: realIdentity,
        },
        _sum: { amount: true },
      }),
      this.prisma.user.count({
        where: { AND: [realUser, hasAccountType(Role.INDIVIDUAL)] },
      }),
      this.prisma.user.count({
        where: { AND: [realUser, hasAccountType(Role.COMPANY)] },
      }),
      this.prisma.user.count({
        where: { AND: [realUser, hasAccountType(Role.OFFICE)] },
      }),
      // The newest profiles, not the newest accounts: a company or office
      // added to an existing account is a registration too, and by account
      // it never showed here (QA: "missing from the admin dashboard")
      this.prisma.identity.findMany({
        where: realIdentity,
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          individualData: { select: { name: true } },
          companyData: { select: { name: true } },
          officeData: { select: { name: true } },
          user: { include: { activePlan: true } },
        },
      }),
      // A company is live from sign-up: what waits is its «طلب التوثيق».
      // A work queue, so test accounts' requests stay in it.
      this.prisma.companyVerificationRequest.findMany({
        where: { status: VerificationStatus.PENDING },
        take: 7,
        orderBy: { submittedAt: 'desc' },
        select: {
          id: true,
          identityId: true,
          licenseNumber: true,
          licenseActivity: true,
          licenseExpiry: true,
          licenseFileUrl: true,
          submittedAt: true,
          identity: {
            select: { companyData: { select: { name: true, logoUrl: true } } },
          },
        },
      }),
      this.prisma.officeIdentityData.findMany({
        where: { status: ApprovalStatus.PENDING },
        take: 7,
        orderBy: { createdAt: 'desc' },
        select: {
          identityId: true,
          name: true,
          licenseNumber: true,
          licenseActivity: true,
          licenseExpiry: true,
          licenseFileUrl: true,
          logoUrl: true,
          createdAt: true,
        },
      }),
      this.revenueByKuwaitMonth(
        kuwaitMonthStart(now, REVENUE_MONTHS - 1),
        kuwaitMonthStart(now, -1),
        internalIds,
      ),
    ]);

    const revenueTotal = roundKwd(revenueThisMonthAgg._sum.amount ?? 0);
    const revenuePrevious = roundKwd(revenuePreviousAgg._sum.amount ?? 0);

    // Every month of the window, empty ones as 0 (a month with no paid
    // invoice did earn 0)
    const byKey = new Map(
      revenueByMonthRows.map((row) => [`${row.year}-${row.month}`, row.amount]),
    );
    const revenueByMonth = Array.from({ length: REVENUE_MONTHS }, (_, i) => {
      const { year, month } = kuwaitYearMonth(
        kuwaitMonthStart(now, REVENUE_MONTHS - 1 - i),
      );
      return {
        month: ARABIC_MONTHS[month],
        year,
        amount: roundKwd(byKey.get(`${year}-${month}`) ?? 0),
      };
    });

    const recentRegistrations = recentUsers.map((profile) => {
      const { user } = profile;
      let accountType: 'فرد' | 'شركة' | 'مكتب عقاري' = 'فرد';
      if (profile.type === 'COMPANY') accountType = 'شركة';
      if (profile.type === 'OFFICE') accountType = 'مكتب عقاري';

      return {
        // One row per profile; `userId` is the account it belongs to
        id: profile.id,
        userId: user.id,
        name:
          profile.companyData?.name ||
          profile.officeData?.name ||
          profile.individualData?.name ||
          user.name ||
          user.email ||
          user.phone ||
          'بدون اسم',
        email: user.email || user.phone || '—',
        accountType,
        planName: user.activePlan?.name ?? null,
        createdAt: profile.createdAt,
      };
    });

    const pendingVerifications = [
      ...pendingCompanies.map((c) => ({
        identityId: c.identityId,
        name: c.identity.companyData?.name ?? '',
        type: 'شركة' as const,
        licenseNumber: c.licenseNumber,
        licenseActivity: c.licenseActivity,
        licenseExpiry: c.licenseExpiry,
        licenseFileUrl: c.licenseFileUrl,
        logoUrl: c.identity.companyData?.logoUrl ?? null,
        createdAt: c.submittedAt,
      })),
      ...pendingOffices.map((o) => ({
        identityId: o.identityId,
        name: o.name,
        type: 'مكتب عقاري' as const,
        licenseNumber: o.licenseNumber,
        licenseActivity: o.licenseActivity,
        licenseExpiry: o.licenseExpiry,
        licenseFileUrl: o.licenseFileUrl,
        logoUrl: o.logoUrl,
        createdAt: o.createdAt,
      })),
    ].slice(0, 7);

    return {
      metrics: {
        totalUsers: totalUsersNow,
        totalUsersPrevious: totalUsersAtMonthStart,
        totalUsersChangePct: percentChange(
          totalUsersNow,
          totalUsersAtMonthStart,
        ),
        companyTrials: companyTrialsNow,
        companyTrialsPrevious: companyTrialsAtMonthStart,
        companyTrialsChangePct: percentChange(
          companyTrialsNow,
          companyTrialsAtMonthStart,
        ),
        revenueTotal,
        revenuePrevious,
        revenueChangePct: percentChange(revenueTotal, revenuePrevious),
      },
      usersByType: {
        individual: countIndividual,
        company: countCompany,
        office: countOffice,
      },
      revenueByMonth,
      recentRegistrations,
      pendingVerifications,
      period: {
        timeZone: KUWAIT_TIME_ZONE,
        weekStartsOn: WEEK_START_NAME,
        monthStart,
        previousMonthStart,
        previousMonthSameSpanEnd,
      },
      excludedAccounts: internalIds.length,
      generatedAt: now,
    };
  }

  /**
   * Paid revenue per Kuwait calendar month, summed in the database
   * (`date_trunc` on the Kuwait wall clock) rather than by loading every
   * invoice. `paidAt` is stored as UTC without a zone; the bounds are
   * passed as UTC text so the session's time zone can't shift them.
   */
  private async revenueByKuwaitMonth(
    from: Date,
    to: Date,
    internalIds: string[],
  ): Promise<RevenueMonthRow[]> {
    const rows = await this.prisma.$queryRaw<
      { year: number; month: number; amount: number }[]
    >(Prisma.sql`
      SELECT
        EXTRACT(YEAR FROM m.kuwait_month)::int AS "year",
        (EXTRACT(MONTH FROM m.kuwait_month)::int - 1) AS "month",
        SUM(m.amount)::float8 AS "amount"
      FROM (
        SELECT
          date_trunc(
            'month',
            (i."paidAt" AT TIME ZONE 'UTC') AT TIME ZONE ${KUWAIT_TIME_ZONE}
          ) AS kuwait_month,
          i."amount" AS amount
        FROM "Invoice" i
        JOIN "Identity" p ON p."id" = i."identityId"
        WHERE i."status" = 'PAID'
          AND i."paidAt" >= (${from.toISOString()}::timestamptz AT TIME ZONE 'UTC')
          AND i."paidAt" < (${to.toISOString()}::timestamptz AT TIME ZONE 'UTC')
          AND p."userId" <> ALL(${internalIds}::text[])
      ) m
      GROUP BY m.kuwait_month
      ORDER BY m.kuwait_month
    `);
    return rows.map((row) => ({
      year: Number(row.year),
      month: Number(row.month),
      amount: Number(row.amount),
    }));
  }
}

/**
 * A company on its free trial at `at`: a TRIAL period covers that moment
 * and no paid period bought by then is still running (the app calls that
 * ACTIVE, even while the trial's days remain; company-subscription.rules).
 */
function companyOnTrialAt(at: Date): Prisma.IdentityWhereInput {
  return {
    type: IdentityType.COMPANY,
    companySubscriptions: {
      some: { kind: 'TRIAL', startsAt: { lte: at }, endsAt: { gt: at } },
      none: { kind: 'PAID', createdAt: { lte: at }, endsAt: { gt: at } },
    },
  };
}
