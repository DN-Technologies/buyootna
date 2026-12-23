import { Module } from '@nestjs/common';
import { AdminActivityController } from './admin-activity.controller';
import { AdminActivityService } from './admin-activity.service';
import { AdminOverviewController } from './overview/admin-overview.controller';
import { AdminOverviewService } from './overview/admin-overview.service';
import { MetricRollupService } from './overview/metric-rollup.service';
import { AdminMarketplaceController } from './marketplace/admin-marketplace.controller';
import { AdminMarketplaceService } from './marketplace/admin-marketplace.service';
import { AdminGrowthController } from './growth/admin-growth.controller';
import { AdminGrowthService } from './growth/admin-growth.service';

// Read-only usage numbers for the admin (super-admin plan, C2
// admin/analytics/). Every controller here uses AdminApi(), so it gets the
// admin guard (and the permission guard once that is added inside it).
@Module({
  controllers: [
    AdminActivityController,
    AdminOverviewController,
    AdminMarketplaceController,
    AdminGrowthController,
  ],
  providers: [
    AdminActivityService,
    AdminOverviewService,
    MetricRollupService,
    AdminMarketplaceService,
    AdminGrowthService,
  ],
})
export class AdminAnalyticsModule {}
