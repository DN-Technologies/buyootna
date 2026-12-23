import { Get, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../access/require-permission.decorator';
import { AdminApi } from '../../controllers/admin-api.decorator';
import { AdminOverviewQueryDto } from './admin-overview.dto';
import { AdminOverviewService } from './admin-overview.service';

/** «لوحة التحكم» v2 (super-admin plan P1-1), behind admin-v2-overview in the portal. */
@AdminApi()
export class AdminOverviewController {
  constructor(private readonly overview: AdminOverviewService) {}

  @Get('analytics/overview')
  @RequirePermission('dashboard.view')
  @ApiOperation({
    summary:
      'Executive overview: needs-attention counts, six KPI cards (DAU mean, MAU, new accounts, live ads, chats started, revenue) with a compare period, daily active users with a 7-day mean, revenue by product (12 Kuwait months) and weekly lifecycle. Complete Kuwait days from the nightly rollup; internal accounts excluded; max 92 days',
  })
  @ApiCommonErrors()
  getOverview(@Query() query: AdminOverviewQueryDto) {
    return this.overview.overview(query);
  }
}
