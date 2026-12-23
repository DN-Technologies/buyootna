import { Module } from '@nestjs/common';

import { PushModule } from '../../core/push/push.module';
import { ChatModule } from '../chat/chat.module';
import { CompanyClientsModule } from '../company-clients/company-clients.module';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PropertiesModule } from '../properties/properties.module';
import { StoriesModule } from '../stories/stories.module';
import { AudiencePreviewController } from './audience/audience-preview.controller';
import { AudiencePreviewService } from './audience/audience-preview.service';
import { BusinessStoriesGuard } from './business-stories.guard';
import { CampaignStatsService } from './campaigns/campaign-stats';
import { CollectionsController } from './collections/collections.controller';
import { CollectionsService } from './collections/collections.service';
import { MembershipsController, TeamController } from './team/team.controller';
import { ReviewService } from './team/review.service';
import { TemplatesController } from './templates/templates.controller';
import { TemplatesService } from './templates/templates.service';
import { TeamStoriesService } from './team/team-stories.service';
import { TeamGuard } from './team/team.guard';
import { TeamService } from './team/team.service';
import { CampaignSchedulerService } from './campaigns/campaign-scheduler.service';
import { CampaignsController } from './campaigns/campaigns.controller';
import { CampaignsService } from './campaigns/campaigns.service';
import { ClientListsController } from './client-lists/client-lists.controller';
import { ClientListsService } from './client-lists/client-lists.service';
import { DetailsService } from './engagement/details.service';
import { InterestController } from './engagement/interest.controller';
import { InterestNotifier } from './engagement/interest.notifier';
import { InterestService } from './engagement/interest.service';
import { LeadsController } from './leads/leads.controller';
import { LeadsService } from './leads/leads.service';
import { ExpiredListingsService } from './listings/expired-listings.service';
import { ListingsController } from './listings/listings.controller';
import { ListingsService } from './listings/listings.service';
import { PriceDropsService } from './listings/price-drops.service';
import { MatchingController } from './matching/matching.controller';
import { MatchingInsightsController } from './matching/matching-insights.controller';
import { MatchingInsightsService } from './matching/matching-insights.service';
import { MatchingService } from './matching/matching.service';
import { PollsController } from './polls/polls.controller';
import {
  ClientPreferencesController,
  PreferenceSharesController,
  SharedPreferencesController,
} from './preferences/preferences.controller';
import { PreferencesNotifier } from './preferences/preferences.notifier';
import { PreferencesService } from './preferences/preferences.service';
import { PollsService } from './polls/polls.service';
import {
  QuestionsInboxController,
  StoryQuestionsController,
} from './questions/questions.controller';
import { QuestionsInboxService } from './questions/questions-inbox.service';
import { QuestionsNotifier } from './questions/questions.notifier';
import { QuestionsService } from './questions/questions.service';
import { ScheduledStoriesService } from './scheduling/scheduled-stories.service';
import { SchedulingController } from './scheduling/scheduling.controller';
import { StorySchedulerService } from './scheduling/story-scheduler.service';
import { SegmentsController } from './segments/segments.controller';
import { SegmentsService } from './segments/segments.service';
import { ViewingsController } from './viewings/viewings.controller';
import { ViewingsService } from './viewings/viewings.service';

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
    PropertiesModule,
    StoriesModule,
  ],
  controllers: [
    ClientListsController,
    CampaignsController,
    CollectionsController,
    TeamController,
    TemplatesController,
    MembershipsController,
    AudiencePreviewController,
    InterestController,
    LeadsController,
    PollsController,
    StoryQuestionsController,
    QuestionsInboxController,
    ViewingsController,
    ListingsController,
    ClientPreferencesController,
    PreferenceSharesController,
    SharedPreferencesController,
    SegmentsController,
    MatchingController,
    MatchingInsightsController,
    SchedulingController,
  ],
  providers: [
    ClientListsService,
    CampaignsService,
    CampaignSchedulerService,
    CampaignStatsService,
    CollectionsService,
    TeamService,
    TeamStoriesService,
    ReviewService,
    TemplatesService,
    TeamGuard,
    AudiencePreviewService,
    InterestService,
    InterestNotifier,
    DetailsService,
    LeadsService,
    PollsService,
    QuestionsService,
    QuestionsInboxService,
    QuestionsNotifier,
    ViewingsService,
    ListingsService,
    ExpiredListingsService,
    PriceDropsService,
    PreferencesService,
    PreferencesNotifier,
    SegmentsService,
    MatchingService,
    MatchingInsightsService,
    ScheduledStoriesService,
    StorySchedulerService,
    BusinessStoriesGuard,
  ],
})
export class BusinessStoriesModule {}
