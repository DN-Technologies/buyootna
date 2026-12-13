import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminUsersFilterDto } from '../../dto/admin-users-filter.dto';
import { hasAccountType } from './account-type.util';
import {
  USER_ROW_INCLUDE,
  UserRowSource,
  buildUsersWhere,
  toUserRow,
} from './admin-users-list.rules';

/** The admin's users table: one page, its total, and the counts above it. */
@Injectable()
export class AdminUsersListService {
  constructor(private readonly prisma: PrismaService) {}

  async getUsers(filters: AdminUsersFilterDto) {
    const { role, sortOrder = 'desc', sortBy = 'createdAt' } = filters;
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const skip = (page - 1) * limit;

    const { where, statsWhere } = buildUsersWhere(filters);
    const direction: Prisma.SortOrder = sortOrder === 'asc' ? 'asc' : 'desc';
    const byName = sortBy === 'name';

    const typeCount = (type: Role) =>
      this.prisma.user.count({
        where: { ...hasAccountType(type), isAdmin: false },
      });

    const [
      users,
      totalCount,
      totalUsers,
      totalActive,
      totalBlocked,
      totalSuspended,
      countIndividual,
      countOffice,
      countCompany,
    ] = await Promise.all([
      byName
        ? this.prisma.user.findMany({
            where,
            skip,
            take: limit,
            orderBy: { name: direction },
            include: USER_ROW_INCLUDE,
          })
        : this.usersByNewestProfile(where, direction, skip, limit),
      this.prisma.user.count({ where }),
      this.prisma.user.count({ where: statsWhere }),
      this.prisma.user.count({
        where: { ...statsWhere, isDisabled: false, isBlocked: false },
      }),
      this.prisma.user.count({ where: { ...statsWhere, isBlocked: true } }),
      this.prisma.user.count({ where: { ...statsWhere, isDisabled: true } }),
      typeCount(Role.INDIVIDUAL),
      typeCount(Role.OFFICE),
      typeCount(Role.COMPANY),
    ]);

    return {
      data: users.map((user) => toUserRow(user, role)),
      meta: {
        total: totalCount,
        currentPage: page,
        limit,
        totalPages: Math.ceil(totalCount / limit) || 1,
      },
      stats: {
        total: totalUsers,
        active: totalActive,
        blocked: totalBlocked,
        suspended: totalSuspended,
      },
      counts: {
        all: totalUsers,
        individual: countIndividual,
        office: countOffice,
        company: countCompany,
      },
    };
  }

  /**
   * One page of users ordered by their newest profile, not by when the
   * account was created. A company or office added to an existing account
   * is a new entry for the admin: by account date it landed pages deep,
   * among accounts of the same age, and looked missing (QA).
   *
   * Accounts with no profile at all (legacy; none are expected) come last,
   * by account date, so the pages still add up to the total.
   */
  private async usersByNewestProfile(
    where: Prisma.UserWhereInput,
    direction: Prisma.SortOrder,
    skip: number,
    take: number,
  ): Promise<UserRowSource[]> {
    const newest = await this.prisma.identity.groupBy({
      by: ['userId'],
      where: { user: where },
      _max: { createdAt: true },
      orderBy: [{ _max: { createdAt: direction } }, { userId: 'asc' }],
      skip,
      take,
    });
    const ids = newest.map((row) => row.userId);
    const found = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      include: USER_ROW_INCLUDE,
    });
    const byId = new Map(found.map((user) => [user.id, user]));
    const page = ids.flatMap((id) => {
      const user = byId.get(id);
      return user ? [user] : [];
    });
    if (page.length >= take) return page;

    const withProfile = await this.prisma.user.count({
      where: { AND: [where, { identities: { some: {} } }] },
    });
    const rest = await this.prisma.user.findMany({
      where: { AND: [where, { identities: { none: {} } }] },
      orderBy: { createdAt: direction },
      skip: Math.max(0, skip - withProfile),
      take: take - page.length,
      include: USER_ROW_INCLUDE,
    });
    return [...page, ...rest];
  }
}
