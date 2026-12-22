import { Prisma, Role } from '@prisma/client';
import { AdminUsersFilterDto } from '../../dto/admin-users-filter.dto';
import {
  ACCOUNT_TYPE_LABELS,
  accountTypeOf,
  hasAccountType,
} from './account-type.util';
import { accountStatus as accountState } from '../../../auth/account-status.util';

/** What one row of the admin's users table needs from the database. */
export const USER_ROW_INCLUDE = {
  identities: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      individualData: true,
      companyData: true,
      officeData: true,
      _count: { select: { properties: true } },
    },
  },
  activePlan: true,
} satisfies Prisma.UserInclude;

export type UserRowSource = Prisma.UserGetPayload<{
  include: typeof USER_ROW_INCLUDE;
}>;

/** «13/12/2026» */
export function formatArabicDate(date: Date): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getFullYear()}`;
}

/**
 * The users list's filters as a query: the page's `where` (type, status,
 * plan, search) and `statsWhere`, the type alone (the counts above the
 * table ignore the other filters).
 */
export function buildUsersWhere(filters: AdminUsersFilterDto): {
  where: Prisma.UserWhereInput;
  statsWhere: Prisma.UserWhereInput;
} {
  const { search, role, status, plan, subscriptionPlan } = filters;
  const where: Prisma.UserWhereInput = { isAdmin: false };
  const and: Prisma.UserWhereInput[] = [];

  if (role) and.push(hasAccountType(role));
  if (filters.ids) and.push({ id: { in: filters.ids.split(',') } });

  if (status === 'active') {
    where.isDisabled = false;
    where.isBlocked = false;
  } else if (status === 'blocked') {
    where.isBlocked = true;
  } else if (status === 'suspended') {
    where.isDisabled = true;
  }

  const planFilter = subscriptionPlan || plan;
  if (planFilter && planFilter !== 'all') {
    if (planFilter === 'regular' || planFilter === 'العادية') {
      and.push({
        OR: [
          { activePlanId: null },
          { activePlan: { slug: 'regular' } },
          { activePlan: { name: 'العادية' } },
        ],
      });
    } else {
      and.push({
        activePlan: {
          OR: [
            { name: { contains: planFilter, mode: 'insensitive' } },
            { slug: { contains: planFilter, mode: 'insensitive' } },
          ],
        },
      });
    }
  }

  // Name, email, phone, or any persona's name
  if (search && search.trim() !== '') {
    const query = search.trim();
    const like = { contains: query, mode: 'insensitive' as const };
    and.push({
      OR: [
        { name: like },
        { email: like },
        { phone: like },
        {
          identities: {
            some: {
              OR: [
                { companyData: { name: like } },
                { officeData: { name: like } },
                { individualData: { name: like } },
              ],
            },
          },
        },
      ],
    });
  }

  if (and.length > 0) where.AND = and;

  return {
    where,
    statsWhere: { isAdmin: false, ...(role ? hasAccountType(role) : {}) },
  };
}

type Verification = 'موثق' | 'غير موثق' | 'قيد الانتظار' | '—';

function verificationOf(
  data: { status: string; isVerified: boolean } | null | undefined,
): Verification {
  if (!data) return '—';
  if (data.status === 'PENDING') return 'قيد الانتظار';
  if (data.isVerified || data.status === 'APPROVED') return 'موثق';
  return 'غير موثق';
}

/**
 * One row of the users table. In a type's tab the row is that persona (an
 * individual who added a company shows as himself under الأفراد and as the
 * company under الشركات); unfiltered, the strongest one.
 */
export function toUserRow(user: UserRowSource, role?: Role) {
  const accountType = role
    ? ACCOUNT_TYPE_LABELS[role]
    : accountTypeOf(user.role, user.identities);
  const shown = role
    ? user.identities.filter((i) => i.type === (role as string))
    : user.identities;

  const company = user.identities.find((i) => i.type === 'COMPANY');
  const office = user.identities.find((i) => i.type === 'OFFICE');
  const individual = user.identities.find((i) => i.type === 'INDIVIDUAL');

  let name = user.name || 'بدون اسم';
  if (accountType === 'شركة' && company?.companyData?.name) {
    name = company.companyData.name;
  } else if (accountType === 'مكتب عقاري' && office?.officeData?.name) {
    name = office.officeData.name;
  } else if (individual?.individualData?.name) {
    name = individual.individualData.name;
  }

  const verificationStatus: Verification =
    accountType === 'شركة'
      ? verificationOf(company?.companyData)
      : accountType === 'مكتب عقاري'
        ? verificationOf(office?.officeData)
        : '—';

  const accountStatus: 'نشط' | 'محظور' | 'موقوف' = user.isBlocked
    ? 'محظور'
    : user.isDisabled
      ? 'موقوف'
      : 'نشط';

  return {
    id: user.id,
    name,
    email: user.email || user.phone || '—',
    phone: user.phone || '—',
    accountType,
    // Each persona of the account, for its badges and to open the page on
    // the right one
    identities: user.identities.map((i) => ({
      id: i.id,
      type: i.type,
      name:
        i.companyData?.name ??
        i.officeData?.name ??
        i.individualData?.name ??
        null,
      status: i.companyData?.status ?? i.officeData?.status ?? null,
    })),
    verificationStatus,
    subscriptionPlan: user.activePlan?.name || 'العادية',
    adsCount: shown.reduce((sum, i) => sum + (i._count?.properties ?? 0), 0),
    accountStatus,
    accountState: accountState(user),
    suspendedUntil: user.suspendedUntil,
    registrationDate: formatArabicDate(user.createdAt),
  };
}
