import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { ActivityRetentionService } from './activity/activity-retention.service';
import { ActivityService } from './activity/activity.service';
import { AnalyticsEventsController } from './events/analytics-events.controller';
import { AnalyticsEventsService } from './events/analytics-events.service';
import { AnalyticsPartitionsService } from './events/analytics-partitions.service';
import { ServerEventsService } from './events/server-events.service';
import { FeatureUsedInterceptor } from './events/tracks-feature';

// Usage analytics written by the API (super-admin plan, section C2): the
// daily activity rows. Global: fed by the JWT strategy and the chat gateway.
// The admin reads them in features/admin/analytics.
@Global()
// Also the app's product events (P2-1): POST /analytics/events and the
// monthly partitions behind them.
@Module({
  imports: [FeatureFlagsModule],
  controllers: [AnalyticsEventsController],
  providers: [
    ActivityService,
    ActivityRetentionService,
    AnalyticsEventsService,
    AnalyticsPartitionsService,
    // Events the API writes itself (P2-2), and feature_used on the routes
    // marked @TracksFeature
    ServerEventsService,
    { provide: APP_INTERCEPTOR, useClass: FeatureUsedInterceptor },
  ],
  exports: [ActivityService, ServerEventsService],
})
export class AnalyticsModule {}
