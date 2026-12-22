import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { jwtSecret } from '../../../core/utils/jwt-secret';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import {
  AdminAccessController,
  AdminAuditController,
} from './admin-access.controller';
import { AdminAccessService } from './admin-access.service';
import { AdminPermissionsGuard } from './admin-permissions.guard';
import { AdminTwoStepController } from './two-step/admin-two-step.controller';
import { AdminTwoStepService } from './two-step/admin-two-step.service';

/**
 * Global: AdminApi() puts AdminPermissionsGuard on every admin controller,
 * whichever module it's in (AdminModule, FeatureFlagsModule), and the
 * guard's cache must be one instance.
 */
@Global()
@Module({
  // Signs the portal's 8-hour token (same secret as sign-in)
  imports: [JwtModule.register({ secret: jwtSecret() })],
  controllers: [
    AdminAccessController,
    AdminAuditController,
    AdminTwoStepController,
  ],
  providers: [
    AdminAccessService,
    AdminAuditLogService,
    AdminPermissionsGuard,
    AdminTwoStepService,
  ],
  exports: [AdminAccessService, AdminAuditLogService, AdminPermissionsGuard],
})
export class AdminAccessModule {}
