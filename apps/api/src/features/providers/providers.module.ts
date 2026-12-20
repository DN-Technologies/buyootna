import { Module } from '@nestjs/common';

import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { ProvidersController } from './providers.controller';
import { ProvidersGuard } from './providers.guard';
import { ProvidersService } from './providers.service';

/** «مزود خدمة فردي» (plan individual-providers), behind its flag. */
@Module({
  imports: [FeatureFlagsModule],
  controllers: [ProvidersController],
  providers: [ProvidersService, ProvidersGuard],
  exports: [ProvidersService],
})
export class ProvidersModule {}
