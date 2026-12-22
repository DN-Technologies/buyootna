import { Module } from '@nestjs/common';
import { AdminActivityController } from './admin-activity.controller';
import { AdminActivityService } from './admin-activity.service';
import { AdminGrowthController } from './growth/admin-growth.controller';
import { AdminGrowthService } from './growth/admin-growth.service';

// Read-only usage numbers for the admin (super-admin plan, C2
// admin/analytics/). Every controller here uses AdminApi(), so it gets the
// admin guard (and the permission guard once that is added inside it).
@Module({
  controllers: [AdminActivityController, AdminGrowthController],
  providers: [AdminActivityService, AdminGrowthService],
})
export class AdminAnalyticsModule {}
