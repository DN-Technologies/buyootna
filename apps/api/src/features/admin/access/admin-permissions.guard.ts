import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { setRequestAdminRoles } from '../../../core/observability/request-context';
import type { AdminPermission } from './admin-permissions';
import { AdminAccessService } from './admin-access.service';
import {
  ADMIN_PERMISSION_KEY,
  ADMIN_SELF_KEY,
} from './require-permission.decorator';

interface RequestWithUser extends Request {
  user?: RequestUser;
}

/** Off only with ADMIN_PERMISSIONS_ENFORCED=false: then any admin passes, as before roles. */
export function permissionsEnforced(): boolean {
  return process.env.ADMIN_PERMISSIONS_ENFORCED !== 'false';
}

/**
 * Runs after AdminGuard (signed in, isAdmin): the admin's roles must grant
 * the route's permission. A route with no @RequirePermission (and no
 * @AdminSelf) is refused, so a forgotten tag fails closed.
 */
@Injectable()
export class AdminPermissionsGuard implements CanActivate {
  private readonly logger = new Logger(AdminPermissionsGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly access: AdminAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const userId = request.user?.userId;
    if (!userId)
      throw new ForbiddenException(
        'هذا الحساب لا يملك صلاحية الوصول إلى لوحة التحكم',
      );

    const targets = [context.getHandler(), context.getClass()];
    const required = this.reflector.getAllAndOverride<
      AdminPermission[] | undefined
    >(ADMIN_PERMISSION_KEY, targets);
    const self = this.reflector.getAllAndOverride<boolean | undefined>(
      ADMIN_SELF_KEY,
      targets,
    );

    const grants = await this.access.grantsFor(userId);
    setRequestAdminRoles(grants.roleKeys);

    if (self) return true;
    if (!required?.length) {
      this.logger.error(
        `Admin route without a permission refused: ${context.getClass().name}.${context.getHandler().name}`,
      );
      throw new ForbiddenException('هذه الصفحة غير متاحة');
    }
    if (!permissionsEnforced()) return true;
    if (required.some((key) => grants.permissions.has(key))) return true;

    throw new ForbiddenException({
      statusCode: 403,
      code: 'ADMIN_PERMISSION_REQUIRED',
      message: 'لا تملك صلاحية لهذا الإجراء',
      required,
    });
  }
}
