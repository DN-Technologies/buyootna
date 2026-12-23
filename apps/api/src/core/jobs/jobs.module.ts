import { Global, Module } from '@nestjs/common';
// Installs the @Cron wrapper as soon as this file loads (before the app)
import './job-run.hook';
import { JobRunService } from './job-run.service';
import { SystemMetricsService } from './system-metrics.service';

/** Job runs and request-minute history for «صحة النظام» (P1-6). */
@Global()
@Module({
  providers: [JobRunService, SystemMetricsService],
  exports: [JobRunService],
})
export class JobsModule {}
