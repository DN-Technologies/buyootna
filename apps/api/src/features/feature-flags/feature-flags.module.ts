import { Module } from '@nestjs/common';

import { AdminAuditLogService } from '../admin/services/audit/admin-audit-log.service';
import {
  AdminFeatureFlagsController,
  FeatureFlagsController,
} from './feature-flags.controller';
import { FeatureFlagsService } from './feature-flags.service';

@Module({
  controllers: [FeatureFlagsController, AdminFeatureFlagsController],
  providers: [FeatureFlagsService, AdminAuditLogService],
  // API code can gate on a flag: flags.isEnabled('key', userId)
  exports: [FeatureFlagsService],
})
export class FeatureFlagsModule {}
