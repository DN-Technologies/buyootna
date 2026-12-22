import { Module } from '@nestjs/common';
import { AdminActivityController } from './admin-activity.controller';
import { AdminActivityService } from './admin-activity.service';
import { AdminRevenueController } from './revenue/admin-revenue.controller';
import { AdminRevenueService } from './revenue/admin-revenue.service';

// Read-only usage numbers for the admin (super-admin plan, C2
// admin/analytics/). Every controller here uses AdminApi(), so it gets the
// admin guard (and the permission guard once that is added inside it).
@Module({
  controllers: [AdminActivityController, AdminRevenueController],
  providers: [AdminActivityService, AdminRevenueService],
})
export class AdminAnalyticsModule {}
