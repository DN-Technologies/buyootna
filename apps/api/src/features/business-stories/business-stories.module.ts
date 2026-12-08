import { Module } from '@nestjs/common';

import { PushModule } from '../../core/push/push.module';
import { ChatModule } from '../chat/chat.module';
import { CompanyClientsModule } from '../company-clients/company-clients.module';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AudiencePreviewController } from './audience/audience-preview.controller';
import { AudiencePreviewService } from './audience/audience-preview.service';
import { BusinessStoriesGuard } from './business-stories.guard';
import { ClientListsController } from './client-lists/client-lists.controller';
import { ClientListsService } from './client-lists/client-lists.service';
import { DetailsService } from './engagement/details.service';
import { InterestController } from './engagement/interest.controller';
import { InterestNotifier } from './engagement/interest.notifier';
import { InterestService } from './engagement/interest.service';

/**
 * Business Stories (docs/business-stories/): every route behind the
 * `business-stories` flag. PrismaModule is global.
 */
@Module({
  imports: [
    FeatureFlagsModule,
    CompanyClientsModule,
    NotificationsModule,
    PushModule,
    ChatModule,
  ],
  controllers: [
    ClientListsController,
    AudiencePreviewController,
    InterestController,
  ],
  providers: [
    ClientListsService,
    AudiencePreviewService,
    InterestService,
    InterestNotifier,
    DetailsService,
    BusinessStoriesGuard,
  ],
})
export class BusinessStoriesModule {}
