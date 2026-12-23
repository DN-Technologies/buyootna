import { Get, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../access/require-permission.decorator';
import { AdminApi } from '../../controllers/admin-api.decorator';
import { AdminMarketplaceQueryDto } from './admin-marketplace.dto';
import { AdminMarketplaceService } from './admin-marketplace.service';

/** «السوق»: supply and demand from the existing tables (P1-3). */
@AdminApi()
export class AdminMarketplaceController {
  constructor(private readonly marketplace: AdminMarketplaceService) {}

  @Get('analytics/marketplace')
  @RequirePermission('growth.analytics.view')
  @ApiOperation({
    summary:
      'Marketplace: ads live now (by type and category), published, closings by reason and median days to close, price drops, favorites, alerts and matches, company requests → offers → accepted → completed, a places table (governorate or area), and the nightly live-ads snapshot per day; compared with the same number of days before; internal accounts excluded (max 92 days)',
  })
  @ApiCommonErrors()
  getMarketplace(@Query() query: AdminMarketplaceQueryDto) {
    return this.marketplace.marketplace(query);
  }
}
