import { Get, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../access/require-permission.decorator';
import { AdminApi } from '../../controllers/admin-api.decorator';
import { AdminRevenueQueryDto } from './admin-revenue.dto';
import { AdminRevenueService } from './admin-revenue.service';

/** «الإيرادات» (P1-5). */
@AdminApi()
export class AdminRevenueController {
  constructor(private readonly revenue: AdminRevenueService) {}

  @Get('analytics/revenue')
  @RequirePermission('billing.view')
  @ApiOperation({
    summary:
      'Revenue in KWD (PAID invoices by the Kuwait day paid) against the same number of days before: paid invoices, paying accounts, average invoice, discount given; by product (ad package, featured ad, company plan) and by plan; 12 months by product; discount codes; company trials started and how many bought a plan; subscriptions now; and the all-time invoice totals, the same as «الاشتراكات والفواتير» (max 366 days)',
  })
  @ApiCommonErrors()
  getRevenue(@Query() query: AdminRevenueQueryDto) {
    return this.revenue.revenue(query);
  }
}
