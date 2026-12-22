import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { RequestUser } from '../../auth/strategies/jwt.strategy';
import {
  ADMIN_PORTAL_ENTRY_KEY,
  ADMIN_TWO_STEP_SETUP_KEY,
  portalSessionRequired,
  twoStepRequiredNow,
} from '../access/two-step/admin-portal';

interface RequestWithUser extends Request {
  user: RequestUser;
}

/**
 * Runs after AuthGuard('jwt'): the account must be an admin, signed in to
 * the portal (its 8-hour token, not the app's), and past 2-step once
 * ADMIN_TWO_STEP_REQUIRED_FROM has come.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();

    if (!request.user?.user?.isAdmin) {
      throw new ForbiddenException(
        'هذا الحساب لا يملك صلاحية الوصول إلى لوحة التحكم',
      );
    }

    const targets = [context.getHandler(), context.getClass()];
    if (
      this.reflector.getAllAndOverride<boolean>(ADMIN_PORTAL_ENTRY_KEY, targets)
    )
      return true;
    if (!portalSessionRequired()) return true;

    const portal = request.user.adminPortal;
    if (!portal) {
      throw new UnauthorizedException({
        statusCode: 401,
        code: 'ADMIN_SESSION_REQUIRED',
        message: 'انتهت جلسة لوحة التحكم، يرجى تسجيل الدخول مرة أخرى',
      });
    }

    if (
      !portal.twoStep &&
      twoStepRequiredNow() &&
      !this.reflector.getAllAndOverride<boolean>(
        ADMIN_TWO_STEP_SETUP_KEY,
        targets,
      )
    ) {
      throw new ForbiddenException({
        statusCode: 403,
        code: 'ADMIN_TWO_STEP_REQUIRED',
        message: 'فعّل التحقق بخطوتين للمتابعة إلى لوحة التحكم',
      });
    }

    return true;
  }
}
