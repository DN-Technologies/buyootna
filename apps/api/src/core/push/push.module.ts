import { Module } from '@nestjs/common';
import { FeatureFlagsModule } from '../../features/feature-flags/feature-flags.module';
import { BadgeService } from './badge.service';
import { PushService } from './push.service';

@Module({
  // Archived chats leave the icon number while their flag is on
  imports: [FeatureFlagsModule],
  providers: [PushService, BadgeService],
  exports: [PushService, BadgeService],
})
export class PushModule {}
