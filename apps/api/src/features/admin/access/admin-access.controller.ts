import { Body, Get, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiParam } from '@nestjs/swagger';
import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { AdminApi } from '../controllers/admin-api.decorator';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import { AdminAccessService } from './admin-access.service';
import { AdminAuditFilterDto } from './dto/admin-audit-filter.dto';
import { SetAdminRolesDto } from './dto/set-admin-roles.dto';
import { AdminSelf, RequirePermission } from './require-permission.decorator';
import { AllowedBeforeTwoStep } from './two-step/admin-portal';

/** The admin team: who holds which role. Only an Owner assigns roles. */
@AdminApi()
export class AdminAccessController {
  constructor(private readonly access: AdminAccessService) {}

  @Get('me')
  @AdminSelf()
  @AllowedBeforeTwoStep()
  @ApiOperation({
    summary:
      "The signed-in admin's roles and permissions (the portal hides what they can't use)",
  })
  @ApiCommonErrors()
  me(@CurrentUser() admin: RequestUser) {
    return this.access.me(admin.userId);
  }

  @Get('team')
  @RequirePermission('team.view')
  @ApiOperation({
    summary: 'Every admin account with its roles and last admin sign-in',
  })
  @ApiCommonErrors()
  team() {
    return this.access.listTeam();
  }

  @Get('roles')
  @RequirePermission('team.view')
  @ApiOperation({
    summary: 'The roles, their permissions and the permission list',
  })
  @ApiCommonErrors()
  roles() {
    return this.access.listRoles();
  }

  @Put('team/:userId/roles')
  @RequirePermission('team.manage')
  @ApiParam({ name: 'userId' })
  @ApiOperation({
    summary:
      "Replace an admin's roles. Owner only; 409 LAST_OWNER if it would leave no Owner; audited with before and after",
  })
  @ApiCommonErrors()
  setRoles(
    @CurrentUser() admin: RequestUser,
    @Param('userId') userId: string,
    @Body() dto: SetAdminRolesDto,
  ) {
    return this.access.setRoles(admin.userId, userId, dto.roleKeys);
  }
}

/** The audit log that can be trusted (AdminAuditEvent). */
@AdminApi()
export class AdminAuditController {
  constructor(private readonly audit: AdminAuditLogService) {}

  @Get('audit')
  @RequirePermission('audit.view')
  @ApiOperation({
    summary:
      'The admin audit log, newest first: filters by actor, action, target, IP and dates (from inclusive, to exclusive); old AdminActionLog rows included',
  })
  @ApiCommonErrors()
  list(@Query() q: AdminAuditFilterDto) {
    return this.audit.query(q);
  }

  @Get('audit/verify')
  @RequirePermission('audit.view')
  @ApiOperation({
    summary:
      "Recompute the audit log's hash chain: ok, rows checked, first broken row",
  })
  @ApiCommonErrors()
  verify() {
    return this.audit.verifyChain();
  }
}
