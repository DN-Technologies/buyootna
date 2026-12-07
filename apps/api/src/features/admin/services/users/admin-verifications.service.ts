import { Injectable } from '@nestjs/common';
import { Prisma, VerificationStatus } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminVerificationsFilterDto } from '../../dto/admin-verifications-filter.dto';

function dayBounds(daysAgo: number) {
  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysAgo,
  );
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysAgo + 1,
  );
  return { start, end };
}

// A company or an office is live from sign-up (owner: offices as
// companies); its row is about the «موثق» badge: its latest «طلب التوثيق»
// (or the licence on file for older accounts)
const COMPANY_INCLUDE = {
  identity: {
    include: {
      user: true,
      verificationRequests: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  },
} satisfies Prisma.CompanyIdentityDataInclude;

type CompanyRow = Prisma.CompanyIdentityDataGetPayload<{
  include: typeof COMPANY_INCLUDE;
}>;
const OFFICE_INCLUDE =
  COMPANY_INCLUDE satisfies Prisma.OfficeIdentityDataInclude;
type OfficeRow = Prisma.OfficeIdentityDataGetPayload<{
  include: typeof OFFICE_INCLUDE;
}>;

const PENDING_REQUEST = {
  identity: {
    verificationRequests: { some: { status: VerificationStatus.PENDING } },
  },
} satisfies Prisma.CompanyIdentityDataWhereInput &
  Prisma.OfficeIdentityDataWhereInput;

// The same filter fits a company's or an office's row
const STATUS_WHERE: Record<
  string,
  | (Prisma.CompanyIdentityDataWhereInput & Prisma.OfficeIdentityDataWhereInput)
  | undefined
> = {
  VERIFIED: { isVerified: true },
  PENDING: PENDING_REQUEST,
  UNVERIFIED: { isVerified: false, NOT: PENDING_REQUEST },
  ALL: undefined,
};

function providerDisplayStatus(
  row: CompanyRow | OfficeRow,
): 'قيد الانتظار' | 'موثق' | 'غير موثق' {
  if (row.isVerified) return 'موثق';
  const request = row.identity.verificationRequests[0];
  return request?.status === VerificationStatus.PENDING
    ? 'قيد الانتظار'
    : 'غير موثق';
}

@Injectable()
export class AdminVerificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getVerifications(filters: AdminVerificationsFilterDto) {
    const {
      search,
      accountType,
      status = 'ALL',
      sortOrder = 'NEWEST',
      page = 1,
      limit = 10,
    } = filters;

    const searchOr = search?.trim()
      ? [
          { name: { contains: search.trim(), mode: 'insensitive' as const } },
          {
            identity: {
              user: {
                email: {
                  contains: search.trim(),
                  mode: 'insensitive' as const,
                },
              },
            },
          },
          {
            identity: {
              user: {
                phone: {
                  contains: search.trim(),
                  mode: 'insensitive' as const,
                },
              },
            },
          },
        ]
      : undefined;

    const statusWhere = STATUS_WHERE[status];
    const companyWhere: Prisma.CompanyIdentityDataWhereInput = {
      ...(statusWhere ?? {}),
      ...(searchOr ? { OR: searchOr } : {}),
    };
    const officeWhere: Prisma.OfficeIdentityDataWhereInput = {
      ...(statusWhere ?? {}),
      ...(searchOr ? { OR: searchOr } : {}),
    };

    // The «طلب التوثيق» counts cover companies and offices (one table)
    const [
      companies,
      offices,
      countAllCompanies,
      countAllOffices,
      pendingCount,
      approvedTodayCount,
      rejectedTodayCount,
    ] = await Promise.all([
      accountType === 'مكتب عقاري'
        ? Promise.resolve([] as CompanyRow[])
        : this.prisma.companyIdentityData.findMany({
            where: companyWhere,
            include: COMPANY_INCLUDE,
          }),
      accountType === 'شركة'
        ? Promise.resolve([] as OfficeRow[])
        : this.prisma.officeIdentityData.findMany({
            where: officeWhere,
            include: OFFICE_INCLUDE,
          }),
      this.prisma.companyIdentityData.count(),
      this.prisma.officeIdentityData.count(),
      this.prisma.companyVerificationRequest.count({
        where: { status: VerificationStatus.PENDING },
      }),
      this.prisma.companyVerificationRequest.count({
        where: {
          status: VerificationStatus.APPROVED,
          reviewedAt: { gte: dayBounds(0).start, lt: dayBounds(0).end },
        },
      }),

      this.prisma.companyVerificationRequest.count({
        where: {
          status: VerificationStatus.CHANGES_REQUESTED,
          reviewedAt: { gte: dayBounds(0).start, lt: dayBounds(0).end },
        },
      }),
    ]);

    const merged: Array<
      | (CompanyRow & { accountType: 'شركة' })
      | (OfficeRow & { accountType: 'مكتب عقاري' })
    > = [
      ...companies.map((c) => ({ ...c, accountType: 'شركة' as const })),
      ...offices.map((o) => ({ ...o, accountType: 'مكتب عقاري' as const })),
    ];

    merged.sort((a, b) =>
      sortOrder === 'OLDEST'
        ? a.createdAt.getTime() - b.createdAt.getTime()
        : b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const total = merged.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const startIdx = (page - 1) * limit;
    const pageRows = merged.slice(startIdx, startIdx + limit);

    const data = pageRows.map((row) => {
      const user = row.identity.user;
      // Its latest «طلب التوثيق» (licence and status)
      const request = row.identity.verificationRequests[0] ?? null;
      const licence = request ?? row;
      const displayStatus = providerDisplayStatus(row);
      // «تحديث البيانات» of a verified account: still «موثق», but waiting
      const reviewable =
        displayStatus !== 'موثق' ||
        request?.status === VerificationStatus.PENDING;
      return {
        identityId: row.identityId,
        userId: user.id,
        name: row.name,
        email: user.email || user.phone || '—',
        accountType: row.accountType,
        status: displayStatus,
        accountStatus:
          user.isBlocked || user.isDisabled
            ? ('موقوف' as const)
            : ('نشط' as const),
        attachmentsText: licence.licenseFileUrl ? '1' : '0',
        sentAt: (request?.submittedAt ?? row.createdAt).toISOString(),
        actionLabel: reviewable ? ('مراجعة' as const) : ('عرض' as const),
        licenseNumber: licence.licenseNumber,
        licenseActivity: licence.licenseActivity,
        licenseExpiry: licence.licenseExpiry,
        licenseFileUrl: licence.licenseFileUrl,
        // The «طلب التوثيق» (null: none sent)
        verificationRequestId: request?.id ?? null,
        verificationRequestStatus: request?.status ?? null,
        // RENEWAL: «تجديد»; currentLicenseExpiry is the expiry it replaces
        verificationRequestKind: request?.kind ?? null,
        currentLicenseExpiry: row.isVerified ? row.licenseExpiry : null,
        verificationIssues: request?.issues ?? null,
        logoUrl: row.logoUrl,
        createdAt: row.createdAt.toISOString(),
      };
    });

    return {
      data,
      meta: {
        total,
        currentPage: page,
        limit,
        totalPages,
      },
      counts: {
        all: countAllCompanies + countAllOffices,
        companies: countAllCompanies,
        offices: countAllOffices,
      },
      stats: {
        pendingCount,
        approvedTodayCount,
        rejectedTodayCount,
      },
    };
  }
}
