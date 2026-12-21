import { Get, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../access/require-permission.decorator';
import { AdminApi } from '../controllers/admin-api.decorator';
import { AdminActivityQueryDto } from './admin-activity.dto';
import { AdminActivityService } from './admin-activity.service';

/** «النشاط اليومي»: daily active users from the ActivityDay history. */
@AdminApi()
export class AdminActivityController {
  constructor(private readonly activity: AdminActivityService) {}

  @Get('analytics/activity')
  @RequirePermission('growth.analytics.view')
  @ApiOperation({
    summary:
      'Daily activity (Kuwait days): DAU, WAU (7 days), MAU (28 days), stickiness and new vs returning, per account and per persona; admins excluded; history starts when ActivityDay shipped (max 92 days per request)',
  })
  @ApiCommonErrors()
  getActivity(@Query() query: AdminActivityQueryDto) {
    return this.activity.activity(query);
  }
}
