import { Module } from '@nestjs/common';

import { PushModule } from '../../core/push/push.module';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProvidersController } from './providers.controller';
import { ProvidersGuard } from './providers.guard';
import { ProvidersService } from './providers.service';
import { ProviderIdRetentionService } from './review/provider-id-retention.service';
import { ProviderNotifierService } from './review/provider-notifier.service';
import { ProviderReviewController } from './review/provider-review.controller';
import { ProviderReviewService } from './review/provider-review.service';

/**
 * «مزود خدمة فردي» (plan individual-providers), behind its flag: the
 * provider's own routes, and the admins' review «مراجعة مقدمي الخدمة» with
 * the daily deletion of ID images (AdminAuditLogService comes from the
 * global AdminAccessModule).
 */
@Module({
  imports: [FeatureFlagsModule, NotificationsModule, PushModule],
  controllers: [ProvidersController, ProviderReviewController],
  providers: [
    ProvidersService,
    ProvidersGuard,
    ProviderReviewService,
    ProviderNotifierService,
    ProviderIdRetentionService,
  ],
  exports: [ProvidersService],
})
export class ProvidersModule {}
