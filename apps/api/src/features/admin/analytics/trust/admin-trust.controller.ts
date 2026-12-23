import { Get, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../access/require-permission.decorator';
import { AdminApi } from '../../controllers/admin-api.decorator';
import { AdminActivityQueryDto } from '../admin-activity.dto';
import { AdminTrustService } from './admin-trust.service';

/** Report SLA and verification times (P1-4). */
@AdminApi()
export class AdminTrustController {
  constructor(private readonly trust: AdminTrustService) {}

  @Get('analytics/trust')
  @RequirePermission('reports.view')
  @ApiOperation({
    summary:
      'Reports against the 24-hour promise: made, closed, median hours to close and the share within 24 h (against the same number of days before), open now by age (under 12 h, 12–20, 20–24, past 24) and unassigned; company verification requests submitted, reviewed and median hours to review, and the waiting queues (max 92 days)',
  })
  @ApiCommonErrors()
  getTrust(@Query() query: AdminActivityQueryDto) {
    return this.trust.trust(query);
  }
}
