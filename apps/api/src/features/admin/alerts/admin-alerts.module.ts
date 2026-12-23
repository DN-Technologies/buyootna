import { Module } from '@nestjs/common';
import { FeatureFlagsModule } from '../../feature-flags/feature-flags.module';
import { AdminModule } from '../admin.module';
import { AdminAlertsController } from './admin-alerts.controller';
import { AdminAlertsEvaluatorService } from './admin-alerts-evaluator.service';
import { AdminAlertsService } from './admin-alerts.service';

// «التنبيهات» (super-admin plan P2-6)
@Module({
  imports: [AdminModule, FeatureFlagsModule],
  controllers: [AdminAlertsController],
  providers: [AdminAlertsService, AdminAlertsEvaluatorService],
})
export class AdminAlertsModule {}
