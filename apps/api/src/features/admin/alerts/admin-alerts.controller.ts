import {
  Body,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { RequirePermission } from '../access/require-permission.decorator';
import { AdminApi } from '../controllers/admin-api.decorator';
import { ALERT_RULE_KEYS } from './alert-rules';
import { AdminAlertsEvaluatorService } from './admin-alerts-evaluator.service';
import { AdminAlertsService } from './admin-alerts.service';
import type { AlertEventState } from './admin-alerts.service';

export class AdminAlertRuleUpdateDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  // null = back to the rule's default
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  threshold?: number | null;
}

export class AdminAlertEventsQueryDto {
  @IsOptional()
  @IsIn(['open', 'resolved', 'all'])
  state?: AlertEventState;

  @IsOptional()
  @IsIn(ALERT_RULE_KEYS)
  ruleKey?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

/**
 * «التنبيهات» (super-admin plan P2-6). Platform-area keys until an
 * alerts.* key comes with the roles work: flags.view to read, flags.edit
 * to change a rule, acknowledge or run the check now.
 */
@AdminApi()
export class AdminAlertsController {
  constructor(
    private readonly alerts: AdminAlertsService,
    private readonly evaluator: AdminAlertsEvaluatorService,
  ) {}

  @Get('alerts/rules')
  @RequirePermission('flags.view')
  @ApiOperation({
    summary:
      'Every alert rule: what it watches, on or off, its threshold and how many events are open',
  })
  @ApiCommonErrors()
  getRules() {
    return this.alerts.rules();
  }

  @Patch('alerts/rules/:key')
  @RequirePermission('flags.edit')
  @ApiOperation({
    summary:
      'Turn a rule on or off or change its threshold (null = default). Audited',
  })
  @ApiCommonErrors()
  updateRule(
    @CurrentUser() admin: RequestUser,
    @Param('key') key: string,
    @Body() dto: AdminAlertRuleUpdateDto,
  ) {
    return this.alerts.updateRule(key, dto, admin.userId);
  }

  @Get('alerts/events')
  @RequirePermission('flags.view')
  @ApiOperation({
    summary: 'Alert events, newest first: open, resolved or all; paginated',
  })
  @ApiCommonErrors()
  getEvents(@Query() q: AdminAlertEventsQueryDto) {
    return this.alerts.events(q);
  }

  @Post('alerts/events/:id/ack')
  @RequirePermission('flags.edit')
  @ApiOperation({
    summary:
      'Mark an event as seen (someone is on it). It stays open until the condition clears. Audited',
  })
  @ApiCommonErrors()
  acknowledge(
    @CurrentUser() admin: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.alerts.acknowledge(id, admin.userId);
  }

  @Post('alerts/evaluate')
  @RequirePermission('flags.edit')
  @ApiOperation({
    summary:
      'Run the check now instead of waiting for the next 5 minutes; does nothing while no admin has admin-v2-alerts',
  })
  @ApiCommonErrors()
  evaluate() {
    return this.evaluator.run();
  }
}
