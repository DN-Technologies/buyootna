import { Global, Module } from '@nestjs/common';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import {
  AdminAccessController,
  AdminAuditController,
} from './admin-access.controller';
import { AdminAccessService } from './admin-access.service';
import { AdminPermissionsGuard } from './admin-permissions.guard';

/**
 * Global: AdminApi() puts AdminPermissionsGuard on every admin controller,
 * whichever module it's in (AdminModule, FeatureFlagsModule), and the
 * guard's cache must be one instance.
 */
@Global()
@Module({
  controllers: [AdminAccessController, AdminAuditController],
  providers: [AdminAccessService, AdminAuditLogService, AdminPermissionsGuard],
  exports: [AdminAccessService, AdminAuditLogService, AdminPermissionsGuard],
})
export class AdminAccessModule {}
