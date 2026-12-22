import { Module } from '@nestjs/common';
import { AdminActivityController } from './admin-activity.controller';
import { AdminActivityService } from './admin-activity.service';
import { AdminTrustController } from './trust/admin-trust.controller';
import { AdminTrustService } from './trust/admin-trust.service';

// Read-only usage numbers for the admin (super-admin plan, C2
// admin/analytics/). Every controller here uses AdminApi(), so it gets the
// admin guard (and the permission guard once that is added inside it).
@Module({
  controllers: [AdminActivityController, AdminTrustController],
  providers: [AdminActivityService, AdminTrustService],
})
export class AdminAnalyticsModule {}
