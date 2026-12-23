import { Body, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { RequirePermission } from '../access/require-permission.decorator';
import { AdminApi } from '../controllers/admin-api.decorator';
import { AdminExportJobsService } from './admin-export-jobs.service';
import { EXPORT_DATASETS } from './export-datasets';
import type { ExportDataset } from './export-datasets';

export class AdminExportRequestDto {
  @IsIn(EXPORT_DATASETS)
  dataset!: ExportDataset;

  // The dataset's filters: the users list's, or the audit page's
  @IsOptional()
  @IsObject()
  filters?: Record<string, unknown>;
}

export class AdminExportsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  // Everyone's exports (needs audit.view)
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  all?: boolean;
}

/**
 * Export jobs (super-admin plan P2-7). The route needs one of the export
 * permissions; each dataset then needs its own (users.export for
 * accounts, audit.view for the audit log), checked in the service.
 */
@AdminApi()
export class AdminExportsController {
  constructor(private readonly exports: AdminExportJobsService) {}

  @Post('exports')
  @RequirePermission('users.export', 'audit.view')
  @ApiOperation({
    summary:
      'Ask for a CSV built in the background (up to 50,000 rows): users (users.export) or audit (audit.view). Audited. 429 with 3 still waiting',
  })
  @ApiCommonErrors()
  request(
    @CurrentUser() admin: RequestUser,
    @Body() dto: AdminExportRequestDto,
  ) {
    return this.exports.request(admin.userId, dto.dataset, dto.filters);
  }

  @Get('exports')
  @RequirePermission('users.export', 'audit.view')
  @ApiOperation({
    summary:
      "The export history, newest first: your own, or everyone's with all=true (audit.view)",
  })
  @ApiCommonErrors()
  list(@CurrentUser() admin: RequestUser, @Query() q: AdminExportsQueryDto) {
    return this.exports.list(admin.userId, q);
  }

  @Get('exports/:id/link')
  @RequirePermission('users.export', 'audit.view')
  @ApiOperation({
    summary:
      "A 15-minute signed link to a ready file, for the admin who asked for it only; 410 once it's gone (24 hours). Audited",
  })
  @ApiCommonErrors()
  link(
    @CurrentUser() admin: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.exports.link(admin.userId, id);
  }
}
