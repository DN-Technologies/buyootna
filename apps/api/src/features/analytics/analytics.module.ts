import { Global, Module } from '@nestjs/common';
import { ActivityRetentionService } from './activity/activity-retention.service';
import { ActivityService } from './activity/activity.service';

// Usage analytics written by the API (super-admin plan, section C2): the
// daily activity rows. Global: fed by the JWT strategy and the chat gateway.
// The admin reads them in features/admin/analytics.
@Global()
@Module({
  providers: [ActivityService, ActivityRetentionService],
  exports: [ActivityService],
})
export class AnalyticsModule {}
