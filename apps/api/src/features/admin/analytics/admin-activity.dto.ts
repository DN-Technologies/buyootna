import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** GET /admin/analytics/activity: Kuwait days, both ends included. */
export class AdminActivityQueryDto {
  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'First Kuwait day (YYYY-MM-DD); default 29 days before `to`',
  })
  @IsOptional()
  @Matches(DAY, { message: 'from: YYYY-MM-DD' })
  from?: string;

  @ApiPropertyOptional({
    example: '2026-12-30',
    description: 'Last Kuwait day (YYYY-MM-DD); default today in Kuwait',
  })
  @IsOptional()
  @Matches(DAY, { message: 'to: YYYY-MM-DD' })
  to?: string;
}
