import { Body, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiParam } from '@nestjs/swagger';
import { CurrentUser } from '../../../../core/decorators/current-user.decorator';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../../auth/strategies/jwt.strategy';
import { AdminApi } from '../../controllers/admin-api.decorator';
import { AdminSelf, RequirePermission } from '../require-permission.decorator';
import { AdminPortalEntry, AllowedBeforeTwoStep } from './admin-portal';
import {
  AdminSessionDto,
  AdminTwoStepCodeDto,
  AdminTwoStepResetDto,
} from './admin-two-step.dto';
import { AdminTwoStepService } from './admin-two-step.service';

/** The admin portal's sign-in step after the password, and 2-step set-up. */
@AdminApi()
export class AdminTwoStepController {
  constructor(private readonly twoStep: AdminTwoStepService) {}

  @Post('session')
  @HttpCode(200)
  @AdminPortalEntry()
  @AdminSelf()
  @ApiOperation({
    summary:
      "Swap the app's token for the portal's 8-hour token. With 2-step on, needs the code (400 ADMIN_TWO_STEP_CODE_NEEDED / ADMIN_TWO_STEP_INVALID; 403 ADMIN_TWO_STEP_LOCKED after 5 wrong codes)",
  })
  @ApiCommonErrors()
  session(@CurrentUser() admin: RequestUser, @Body() dto: AdminSessionDto) {
    return this.twoStep.startSession(admin, dto.code);
  }

  @Get('two-step')
  @AllowedBeforeTwoStep()
  @AdminSelf()
  @ApiOperation({
    summary:
      "The signed-in admin's 2-step: on or not, backup codes left, and when it becomes required",
  })
  @ApiCommonErrors()
  status(@CurrentUser() admin: RequestUser) {
    return this.twoStep.status(admin.userId);
  }

  @Post('two-step/setup')
  @HttpCode(200)
  @AllowedBeforeTwoStep()
  @AdminSelf()
  @ApiOperation({
    summary:
      'Start setting 2-step up: a new secret and the otpauth:// link for the QR code (409 if already on)',
  })
  @ApiCommonErrors()
  setup(@CurrentUser() admin: RequestUser) {
    return this.twoStep.startSetup(admin);
  }

  @Post('two-step/confirm')
  @HttpCode(200)
  @AllowedBeforeTwoStep()
  @AdminSelf()
  @ApiOperation({
    summary:
      'Turn 2-step on with the first code from the app: returns 10 backup codes (shown once) and a portal token that has passed 2-step',
  })
  @ApiCommonErrors()
  confirm(@CurrentUser() admin: RequestUser, @Body() dto: AdminTwoStepCodeDto) {
    return this.twoStep.confirmSetup(admin, dto.code);
  }

  @Post('two-step/backup-codes')
  @HttpCode(200)
  @AdminSelf()
  @ApiOperation({
    summary:
      '10 new backup codes (the old ones stop working); needs a current code',
  })
  @ApiCommonErrors()
  backupCodes(
    @CurrentUser() admin: RequestUser,
    @Body() dto: AdminTwoStepCodeDto,
  ) {
    return this.twoStep.regenerateBackupCodes(admin, dto.code);
  }

  @Delete('team/:userId/two-step')
  @RequirePermission('team.manage')
  @ApiParam({ name: 'userId' })
  @ApiOperation({
    summary:
      "Owner only: turn another admin's 2-step off (lost phone); audited with the reason. They set it up again at their next sign-in",
  })
  @ApiCommonErrors()
  reset(
    @CurrentUser() admin: RequestUser,
    @Param('userId') userId: string,
    @Body() dto: AdminTwoStepResetDto,
  ) {
    return this.twoStep.resetForAdmin(admin.userId, userId, dto.reason);
  }
}
