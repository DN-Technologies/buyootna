import { Module } from '@nestjs/common';
import { ClientBookGuard } from '../business-stories/business-stories.guard';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { CompanyClientsController } from './company-clients.controller';
import { CompanyClientsService } from './company-clients.service';

/** «قائمة العملاء»: a company's private client book. */
@Module({
  // Offices get the book with Business Stories (ClientBookGuard)
  imports: [FeatureFlagsModule],
  controllers: [CompanyClientsController],
  providers: [CompanyClientsService, ClientBookGuard],
  exports: [CompanyClientsService],
})
export class CompanyClientsModule {}
