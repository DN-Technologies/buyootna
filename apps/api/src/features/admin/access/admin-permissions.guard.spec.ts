import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  runWithRequestId,
  currentRequestAdminRoles,
} from '../../../core/observability/request-context';
import type { AdminPermission } from './admin-permissions';
import type { AdminAccessService } from './admin-access.service';
import { AdminPermissionsGuard } from './admin-permissions.guard';
import { AdminSelf, RequirePermission } from './require-permission.decorator';

class Routes {
  @RequirePermission('billing.view')
  billing() {}

  @RequirePermission('reports.view', 'audit.view')
  either() {}

  @AdminSelf()
  me() {}

  untagged() {}
}

const handlers = Routes.prototype as unknown as Record<
  keyof Routes,
  () => void
>;

function contextFor(
  handler: keyof Routes,
  userId = 'admin-1',
): ExecutionContext {
  return {
    getHandler: () => handlers[handler],
    getClass: () => Routes,
    switchToHttp: () => ({ getRequest: () => ({ user: { userId } }) }),
  } as unknown as ExecutionContext;
}

describe('AdminPermissionsGuard', () => {
  let grants: { roleKeys: string[]; permissions: Set<AdminPermission> };
  let guard: AdminPermissionsGuard;

  beforeEach(() => {
    grants = {
      roleKeys: ['moderator'],
      permissions: new Set<AdminPermission>(['reports.view', 'users.view']),
    };
    const access = {
      grantsFor: jest.fn(() => Promise.resolve(grants)),
    } as unknown as AdminAccessService;
    guard = new AdminPermissionsGuard(new Reflector(), access);
    delete process.env.ADMIN_PERMISSIONS_ENFORCED;
  });

  afterAll(() => delete process.env.ADMIN_PERMISSIONS_ENFORCED);

  it('refuses a Moderator on a billing route with 403 ADMIN_PERMISSION_REQUIRED', async () => {
    const err = await guard
      .canActivate(contextFor('billing'))
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ForbiddenException);
    expect((err as ForbiddenException).getResponse()).toMatchObject({
      code: 'ADMIN_PERMISSION_REQUIRED',
      required: ['billing.view'],
    });
  });

  it('lets in an admin holding any one of the listed permissions', async () => {
    await expect(guard.canActivate(contextFor('either'))).resolves.toBe(true);
  });

  it('lets every admin reach an @AdminSelf route', async () => {
    grants.permissions = new Set();
    await expect(guard.canActivate(contextFor('me'))).resolves.toBe(true);
  });

  it('refuses a route with no permission tag (fails closed), even with the switch off', async () => {
    await expect(
      guard.canActivate(contextFor('untagged')),
    ).rejects.toBeInstanceOf(ForbiddenException);
    process.env.ADMIN_PERMISSIONS_ENFORCED = 'false';
    await expect(
      guard.canActivate(contextFor('untagged')),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('ADMIN_PERMISSIONS_ENFORCED=false lets any admin through a tagged route (the kill switch)', async () => {
    process.env.ADMIN_PERMISSIONS_ENFORCED = 'false';
    await expect(guard.canActivate(contextFor('billing'))).resolves.toBe(true);
  });

  it('notes the roles on the request, for the audit rows it writes', async () => {
    const seen = await runWithRequestId('r-1', async () => {
      await guard.canActivate(contextFor('either'));
      return currentRequestAdminRoles();
    });
    expect(seen).toEqual(['moderator']);
  });
});
