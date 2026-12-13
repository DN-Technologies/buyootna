import { Module } from '@nestjs/common';

import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { ReportsModule } from '../reports/reports.module';

import { StoriesCleanupService } from './stories-cleanup.service';
import { StoriesFeedService } from './stories-feed.service';
import { StoriesMediaService } from './stories-media.service';
import { StoriesController } from './stories.controller';
import { StoriesService } from './stories.service';
import { StoryListingCardsService } from './story-listing-cards.service';

// PrismaModule and StorageModule are global
@Module({
  imports: [ReportsModule, FeatureFlagsModule],
  controllers: [StoriesController],
  providers: [
    StoriesService,
    StoriesFeedService,
    StoriesMediaService,
    StoriesCleanupService,
    StoryListingCardsService,
  ],
  // Reels reuse the upload slot and the file checks
  exports: [StoriesMediaService],
})
export class StoriesModule {}
