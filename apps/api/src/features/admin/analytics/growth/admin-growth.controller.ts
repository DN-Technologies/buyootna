import { Get, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../access/require-permission.decorator';
import { AdminApi } from '../../controllers/admin-api.decorator';
import {
  AdminCohortUsersQueryDto,
  AdminGrowthQueryDto,
} from './admin-growth.dto';
import { AdminGrowthService } from './admin-growth.service';

/** «النمو والاحتفاظ»: growth, retention cohorts and lifecycle (P1-2). */
@AdminApi()
export class AdminGrowthController {
  constructor(private readonly growth: AdminGrowthService) {}

  @Get('analytics/growth')
  @RequirePermission('growth.analytics.view')
  @ApiOperation({
    summary:
      'New accounts and personas per Kuwait day, sign-up method mix and self-suspensions with reasons, against the same number of days before; internal accounts excluded (max 92 days)',
  })
  @ApiCommonErrors()
  getGrowth(@Query() query: AdminGrowthQueryDto) {
    return this.growth.growth(query);
  }

  @Get('analytics/retention')
  @RequirePermission('growth.analytics.view')
  @ApiOperation({
    summary:
      'Weekly retention cohorts (Saturday weeks, "active in week W+n or later", W0…W8) from the start of the ActivityDay history, and 12 weeks of lifecycle (new / returning / resurrecting / dormant); per account; internal accounts excluded',
  })
  @ApiCommonErrors()
  getRetention() {
    return this.growth.retention();
  }

  @Get('analytics/retention/users')
  @RequirePermission('users.view')
  @ApiOperation({
    summary:
      'The accounts behind one retention cell (signup week, n): active in week W+n or later, or (active=false) the rest; 50 per page',
  })
  @ApiCommonErrors()
  getCohortUsers(@Query() query: AdminCohortUsersQueryDto) {
    return this.growth.cohortUsers(query);
  }
}
