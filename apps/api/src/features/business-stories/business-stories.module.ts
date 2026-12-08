import { Module } from '@nestjs/common';

import { CompanyClientsModule } from '../company-clients/company-clients.module';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { AudiencePreviewController } from './audience/audience-preview.controller';
import { AudiencePreviewService } from './audience/audience-preview.service';
import { BusinessStoriesGuard } from './business-stories.guard';
import { ClientListsController } from './client-lists/client-lists.controller';
import { ClientListsService } from './client-lists/client-lists.service';

/**
 * Business Stories (docs/business-stories/): every route behind the
 * `business-stories` flag. PrismaModule is global.
 */
@Module({
  imports: [FeatureFlagsModule, CompanyClientsModule],
  controllers: [ClientListsController, AudiencePreviewController],
  providers: [ClientListsService, AudiencePreviewService, BusinessStoriesGuard],
})
export class BusinessStoriesModule {}
