import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, Matches } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** GET /admin/analytics/overview: complete Kuwait days, both ends included. */
export class AdminOverviewQueryDto {
  @ApiPropertyOptional({
    example: '2026-11-25',
    description: 'First Kuwait day; default 27 days before `to`',
  })
  @IsOptional()
  @Matches(DAY, { message: 'from: YYYY-MM-DD' })
  from?: string;

  @ApiPropertyOptional({
    example: '2026-12-22',
    description:
      'Last Kuwait day; default yesterday (rollups cover complete days)',
  })
  @IsOptional()
  @Matches(DAY, { message: 'to: YYYY-MM-DD' })
  to?: string;

  @ApiPropertyOptional({
    enum: ['previous', 'none'],
    description:
      'previous (default): the same number of days just before; none: no comparison',
  })
  @IsOptional()
  @IsIn(['previous', 'none'])
  compare?: 'previous' | 'none';
}
