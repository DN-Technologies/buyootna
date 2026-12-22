import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import {
  ADMIN_PERMISSIONS,
  type AdminPermission,
  OWNER_ROLE_KEY,
  permissionsOf,
} from './admin-permissions';

export interface AdminGrants {
  roleKeys: string[];
  permissions: Set<AdminPermission>;
}

const CACHE_MS = 30_000;

/** Who in the admin team holds which role, and what that lets them do. */
@Injectable()
export class AdminAccessService {
  // One API container: an in-memory cache, cleared on every role change
  private readonly cache = new Map<
    string,
    { grants: AdminGrants; until: number }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AdminAuditLogService,
  ) {}

  async grantsFor(userId: string): Promise<AdminGrants> {
    const hit = this.cache.get(userId);
    if (hit && hit.until > Date.now()) return hit.grants;

    const rows = await this.prisma.adminRoleAssignment.findMany({
      where: { userId },
      select: { role: { select: { key: true, permissions: true } } },
    });
    const roles = rows.map((r) => r.role);
    const grants: AdminGrants = {
      roleKeys: roles.map((r) => r.key).sort(),
      permissions: new Set(permissionsOf(roles)),
    };
    this.cache.set(userId, { grants, until: Date.now() + CACHE_MS });
    return grants;
  }

  invalidate(userId: string): void {
    this.cache.delete(userId);
  }

  /** GET /admin/me: the signed-in admin's roles and permissions, for the portal's menu. */
  async me(userId: string) {
    const [grants, roles] = await Promise.all([
      this.grantsFor(userId),
      this.prisma.adminRoleAssignment.findMany({
        where: { userId },
        select: { role: { select: { key: true, name: true } } },
      }),
    ]);
    return {
      userId,
      roles: roles
        .map((r) => r.role)
        .sort((a, b) => a.key.localeCompare(b.key)),
      permissions: [...grants.permissions],
      isOwner: grants.roleKeys.includes(OWNER_ROLE_KEY),
    };
  }

  /** GET /admin/team: every admin account, with roles and last admin sign-in. */
  async listTeam() {
    const users = await this.prisma.user.findMany({
      where: {
        OR: [{ isAdmin: true }, { adminRoleAssignments: { some: {} } }],
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isAdmin: true,
        createdAt: true,
        adminTwoStep: { select: { enabledAt: true } },
        adminRoleAssignments: {
          select: {
            grantedAt: true,
            grantedById: true,
            role: { select: { key: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    const signIns = users.length
      ? await this.prisma.adminAuditEvent.groupBy({
          by: ['actorUserId'],
          where: {
            action: 'ADMIN_SIGNED_IN',
            actorUserId: { in: users.map((u) => u.id) },
          },
          _max: { at: true },
        })
      : [];
    const lastSignIn = new Map(
      signIns.map((s) => [s.actorUserId, s._max.at?.toISOString() ?? null]),
    );

    return users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      isAdmin: u.isAdmin,
      roles: u.adminRoleAssignments
        .map((a) => ({ ...a.role, grantedAt: a.grantedAt.toISOString() }))
        .sort((a, b) => a.key.localeCompare(b.key)),
      lastSignInAt: lastSignIn.get(u.id) ?? null,
      twoStepEnabled: !!u.adminTwoStep?.enabledAt,
    }));
  }

  /** GET /admin/roles: the roles and the permission list they draw from. */
  async listRoles() {
    const roles = await this.prisma.adminRole.findMany({
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { assignments: true } } },
    });
    return {
      roles: roles.map((r) => ({
        key: r.key,
        name: r.name,
        description: r.description,
        isSystem: r.isSystem,
        permissions: permissionsOf([r]),
        holders: r._count.assignments,
      })),
      permissions: ADMIN_PERMISSIONS,
    };
  }

  /**
   * PUT /admin/team/:userId/roles: replaces an admin's roles. Only an Owner
   * may, the last Owner can't lose the role, and the change is audited in
   * the same transaction (before and after).
   */
  async setRoles(actorId: string, targetUserId: string, roleKeys: string[]) {
    const actor = await this.grantsFor(actorId);
    if (!actor.roleKeys.includes(OWNER_ROLE_KEY)) {
      throw new ForbiddenException('إسناد الأدوار للمالك فقط');
    }
    const wanted = [...new Set(roleKeys)].sort();

    await this.prisma.$transaction(async (tx) => {
      // Role changes one at a time, so two Owners can't remove each other
      await tx.$queryRaw`SELECT "id" FROM "AdminRole" WHERE "key" = ${OWNER_ROLE_KEY} FOR UPDATE`;

      const target = await tx.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, isAdmin: true },
      });
      if (!target) throw new NotFoundException('المستخدم غير موجود');
      if (!target.isAdmin && wanted.length > 0) {
        throw new BadRequestException('هذا الحساب ليس مشرفاً');
      }

      const roles = await tx.adminRole.findMany({
        where: { key: { in: wanted } },
        select: { id: true, key: true },
      });
      if (roles.length !== wanted.length) {
        const known = new Set(roles.map((r) => r.key));
        throw new BadRequestException(
          `أدوار غير معروفة: ${wanted.filter((k) => !known.has(k)).join('، ')}`,
        );
      }

      const current = await tx.adminRoleAssignment.findMany({
        where: { userId: targetUserId },
        select: { roleId: true, role: { select: { key: true } } },
      });
      const before = current.map((c) => c.role.key).sort();
      const added = roles.filter((r) => !before.includes(r.key));
      const removed = current.filter((c) => !wanted.includes(c.role.key));
      if (!added.length && !removed.length) return;

      if (removed.length) {
        await tx.adminRoleAssignment.deleteMany({
          where: {
            userId: targetUserId,
            roleId: { in: removed.map((r) => r.roleId) },
          },
        });
      }
      if (added.length) {
        await tx.adminRoleAssignment.createMany({
          data: added.map((r) => ({
            userId: targetUserId,
            roleId: r.id,
            grantedById: actorId,
          })),
        });
      }

      const owners = await tx.adminRoleAssignment.count({
        where: { role: { key: OWNER_ROLE_KEY }, user: { isAdmin: true } },
      });
      if (owners === 0) {
        throw new ConflictException({
          statusCode: 409,
          code: 'LAST_OWNER',
          message: 'لا يمكن إزالة آخر مالك: أسند دور المالك لمشرف آخر أولاً',
        });
      }

      const sensitiveAdded = added.length
        ? permissionsOf(
            await tx.adminRole.findMany({
              where: { id: { in: added.map((r) => r.id) } },
            }),
          ).filter((k) => ADMIN_PERMISSIONS.find((p) => p.key === k)?.sensitive)
        : [];

      await this.audit.record(
        {
          actorAdminId: actorId,
          action: 'ADMIN_ROLES_CHANGED',
          targetType: 'ADMIN',
          targetId: targetUserId,
          targetUserId,
          metadata: {
            before,
            after: wanted,
            added: added.map((r) => r.key),
            removed: removed.map((r) => r.role.key),
            sensitivePermissionsGranted: sensitiveAdded,
          },
        },
        tx,
      );
    });

    this.invalidate(targetUserId);
    const team = await this.listTeam();
    return team.find((m) => m.id === targetUserId) ?? null;
  }
}
