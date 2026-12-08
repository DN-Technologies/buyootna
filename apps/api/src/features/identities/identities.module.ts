import { Module } from '@nestjs/common';
import { PushModule } from '../../core/push/push.module';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { NotificationsModule } from '../notifications/notifications.module';
import {
  IdentitiesController,
  ProfilesController,
} from './identities.controller';
import { IdentitiesService } from './identities.service';
import { IdentityContactPhoneService } from './identity-contact-phone.service';
import { CompanyVerificationController } from './verification/company-verification.controller';
import { CompanyVerificationService } from './verification/company-verification.service';
import { LicenseRenewalService } from './verification/license-renewal.service';
import { VerificationNotifierService } from './verification/verification-notifier.service';
import { VerificationRenewalService } from './verification/verification-renewal.service';
import { VerificationRepository } from './verification/verification-repository';
import { VerificationReviewService } from './verification/verification-review.service';

@Module({
  imports: [NotificationsModule, PushModule, FeatureFlagsModule],
  controllers: [
    IdentitiesController,
    ProfilesController,
    CompanyVerificationController,
  ],
  providers: [
    IdentitiesService,
    IdentityContactPhoneService,
    VerificationRepository,
    CompanyVerificationService,
    VerificationRenewalService,
    VerificationReviewService,
    VerificationNotifierService,
    LicenseRenewalService,
  ],
  exports: [
    IdentitiesService,
    IdentityContactPhoneService,
    VerificationReviewService,
    VerificationNotifierService,
  ],
})
export class IdentitiesModule {}
