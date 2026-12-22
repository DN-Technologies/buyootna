import { Module } from '@nestjs/common';
import { AdminActivityController } from './admin-activity.controller';
import { AdminActivityService } from './admin-activity.service';
import { AdminConversationsController } from './conversations/admin-conversations.controller';
import { AdminConversationsService } from './conversations/admin-conversations.service';

// Read-only usage numbers for the admin (super-admin plan, C2
// admin/analytics/). Every controller here uses AdminApi(), so it gets the
// admin guard (and the permission guard once that is added inside it).
@Module({
  controllers: [AdminActivityController, AdminConversationsController],
  providers: [AdminActivityService, AdminConversationsService],
})
export class AdminAnalyticsModule {}
