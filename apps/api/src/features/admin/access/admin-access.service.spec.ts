/* eslint-disable @typescript-eslint/require-await -- the fakes stand in for Prisma's async methods */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import { AdminAccessService } from './admin-access.service';

const ROLES = {
  owner: { id: 'r-owner', key: 'owner', permissions: [] as string[] },
  moderator: { id: 'r-mod', key: 'moderator', permissions: ['reports.view'] },
};

/** An in-memory stand-in for the three tables the role change touches. */
function fakeDb(
  assignments: { userId: string; roleKey: keyof typeof ROLES }[],
  admins = ['owner-1', 'admin-2'],
) {
  const state = { assignments: [...assignments] };
  const roleByKey = (k: string) =>
    Object.values(ROLES).find((r) => r.key === k);
  const roleById = (id: string) =>
    Object.values(ROLES).find((r) => r.id === id);
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: 'r-owner' }]),
    user: {
      findUnique: jest.fn(async ({ where }: { where: { id: string } }) =>
        where.id === 'nobody'
          ? null
          : { id: where.id, isAdmin: admins.includes(where.id) },
      ),
    },
    adminRole: {
      findMany: jest.fn(
        async ({
          where,
        }: {
          where: { key?: { in: string[] }; id?: { in: string[] } };
        }) => {
          if (where.key) return where.key.in.map(roleByKey).filter(Boolean);
          return (where.id?.in ?? []).map(roleById).filter(Boolean);
        },
      ),
    },
    adminRoleAssignment: {
      findMany: jest.fn(async ({ where }: { where: { userId: string } }) =>
        state.assignments
          .filter((a) => a.userId === where.userId)
          .map((a) => ({
            roleId: ROLES[a.roleKey].id,
            role: { key: a.roleKey, permissions: ROLES[a.roleKey].permissions },
          })),
      ),
      deleteMany: jest.fn(
        async ({
          where,
        }: {
          where: { userId: string; roleId: { in: string[] } };
        }) => {
          state.assignments = state.assignments.filter(
            (a) =>
              !(
                a.userId === where.userId &&
                where.roleId.in.includes(ROLES[a.roleKey].id)
              ),
          );
        },
      ),
      createMany: jest.fn(
        async ({ data }: { data: { userId: string; roleId: string }[] }) => {
          for (const d of data)
            state.assignments.push({
              userId: d.userId,
              roleKey: roleById(d.roleId)!.key as keyof typeof ROLES,
            });
        },
      ),
      count: jest.fn(
        async () =>
          state.assignments.filter(
            (a) => a.roleKey === 'owner' && admins.includes(a.userId),
          ).length,
      ),
    },
  };
  const prisma = {
    ...tx,
    $transaction: jest.fn(async (fn: (t: typeof tx) => Promise<unknown>) => {
      const snapshot = [...state.assignments];
      try {
        return await fn(tx);
      } catch (e) {
        state.assignments = snapshot; // rolled back
        throw e;
      }
    }),
    user: { ...tx.user, findMany: jest.fn().mockResolvedValue([]) },
    adminAuditEvent: { groupBy: jest.fn().mockResolvedValue([]) },
  };
  return { prisma, tx, state };
}

// expect.objectContaining is typed any; nested inside another matcher it trips no-unsafe-assignment
const containing = (o: object): unknown =>
  expect.objectContaining(o) as unknown;

describe('AdminAccessService.setRoles', () => {
  function build(
    assignments: { userId: string; roleKey: keyof typeof ROLES }[],
  ) {
    const db = fakeDb(assignments);
    const audit = { record: jest.fn().mockResolvedValue(undefined) };
    const service = new AdminAccessService(
      db.prisma as unknown as PrismaService,
      audit as unknown as AdminAuditLogService,
    );
    return { ...db, audit, service };
  }

  it('lets an Owner give a role, audited in the same transaction with before and after', async () => {
    const { service, audit, tx, state } = build([
      { userId: 'owner-1', roleKey: 'owner' },
    ]);
    await service.setRoles('owner-1', 'admin-2', ['moderator']);
    expect(state.assignments).toContainEqual({
      userId: 'admin-2',
      roleKey: 'moderator',
    });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        actorAdminId: 'owner-1',
        action: 'ADMIN_ROLES_CHANGED',
        targetUserId: 'admin-2',
        metadata: containing({
          before: [],
          after: ['moderator'],
          added: ['moderator'],
          removed: [],
        }),
      }),
      tx,
    );
  });

  it('refuses anyone but an Owner, even one holding team.manage some other way', async () => {
    const { service, audit } = build([
      { userId: 'admin-2', roleKey: 'moderator' },
      { userId: 'owner-1', roleKey: 'owner' },
    ]);
    await expect(
      service.setRoles('admin-2', 'admin-2', ['owner']),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('never removes the last Owner (409 LAST_OWNER) and changes nothing', async () => {
    const { service, state, audit } = build([
      { userId: 'owner-1', roleKey: 'owner' },
    ]);
    const err = await service
      .setRoles('owner-1', 'owner-1', ['moderator'])
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ConflictException);
    expect((err as ConflictException).getResponse()).toMatchObject({
      code: 'LAST_OWNER',
    });
    expect(state.assignments).toEqual([
      { userId: 'owner-1', roleKey: 'owner' },
    ]);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('lets an Owner step down when another Owner remains', async () => {
    const { service, state } = build([
      { userId: 'owner-1', roleKey: 'owner' },
      { userId: 'admin-2', roleKey: 'owner' },
    ]);
    await service.setRoles('owner-1', 'owner-1', []);
    expect(state.assignments).toEqual([
      { userId: 'admin-2', roleKey: 'owner' },
    ]);
  });

  it('refuses an unknown role and a non-admin account', async () => {
    const { service } = build([{ userId: 'owner-1', roleKey: 'owner' }]);
    await expect(
      service.setRoles('owner-1', 'admin-2', ['superuser']),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.setRoles('owner-1', 'normal-user', ['moderator']),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('writes nothing when the roles are already those', async () => {
    const { service, audit, tx } = build([
      { userId: 'owner-1', roleKey: 'owner' },
      { userId: 'admin-2', roleKey: 'moderator' },
    ]);
    await service.setRoles('owner-1', 'admin-2', ['moderator']);
    expect(audit.record).not.toHaveBeenCalled();
    expect(tx.adminRoleAssignment.createMany).not.toHaveBeenCalled();
  });

  it("clears the target's cached rights, so their next request uses the new ones", async () => {
    const { service } = build([
      { userId: 'owner-1', roleKey: 'owner' },
      { userId: 'admin-2', roleKey: 'moderator' },
    ]);
    expect([...(await service.grantsFor('admin-2')).permissions]).toEqual([
      'reports.view',
    ]);
    await service.setRoles('owner-1', 'admin-2', ['owner']);
    expect((await service.grantsFor('admin-2')).roleKeys).toEqual(['owner']);
  });
});
