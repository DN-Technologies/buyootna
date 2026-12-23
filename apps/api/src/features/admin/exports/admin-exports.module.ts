import { Module } from '@nestjs/common';
import { FeatureFlagsModule } from '../../feature-flags/feature-flags.module';
import { AdminModule } from '../admin.module';
import { AdminExportJobsService } from './admin-export-jobs.service';
import { AdminExportWorkerService } from './admin-export-worker.service';
import { AdminExportsController } from './admin-exports.controller';

// Export jobs (super-admin plan P2-7)
@Module({
  imports: [AdminModule, FeatureFlagsModule],
  controllers: [AdminExportsController],
  providers: [AdminExportJobsService, AdminExportWorkerService],
})
export class AdminExportsModule {}
