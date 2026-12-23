import { Get, Param, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../access/require-permission.decorator';
import { AdminApi } from '../controllers/admin-api.decorator';
import { AdminSystemService, TRAFFIC_MAX_HOURS } from './admin-system.service';

export class AdminTrafficQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'hours: عدد صحيح' })
  @Min(1)
  @Max(TRAFFIC_MAX_HOURS)
  hours?: number;
}

/**
 * «صحة النظام» (super-admin plan P1-6). flags.view, the platform area's
 * read permission, until a system.view key is added with the roles work.
 */
@AdminApi()
export class AdminSystemController {
  constructor(private readonly system: AdminSystemService) {}

  @Get('system/health')
  @RequirePermission('flags.view')
  @ApiOperation({
    summary:
      'Is each part up: database, migrations, file storage, email, SMS, the API process and the web apps (the testing portal checks)',
  })
  @ApiCommonErrors()
  getHealth() {
    return this.system.checks();
  }

  @Get('system/jobs')
  @RequirePermission('flags.view')
  @ApiOperation({
    summary:
      'Every scheduled job: its last run (status, time, duration, error), its last failure, and runs, failures and average time in the last 24 hours. A failed run shows as soon as it ends',
  })
  @ApiCommonErrors()
  getJobs() {
    return this.system.jobs();
  }

  @Get('system/jobs/:job/runs')
  @RequirePermission('flags.view')
  @ApiOperation({ summary: "One job's last 50 runs, newest first" })
  @ApiCommonErrors()
  getRuns(@Param('job') job: string) {
    return this.system.runs(job);
  }

  @Get('system/traffic')
  @RequirePermission('flags.view')
  @ApiOperation({
    summary:
      'Requests, 4xx and 5xx, and p95 over the last hours (default 24, max 168) from the stored minutes, the slowest and failing routes, and the exact last hour of this process',
  })
  @ApiCommonErrors()
  getTraffic(@Query() query: AdminTrafficQueryDto) {
    return this.system.traffic(query.hours);
  }
}
