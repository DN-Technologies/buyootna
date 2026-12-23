import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { RETENTION_OFFSETS } from './growth-math';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** GET /admin/analytics/growth: Kuwait days, both ends included. */
export class AdminGrowthQueryDto {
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

/** GET /admin/analytics/retention/users: one heat-map cell. */
export class AdminCohortUsersQueryDto {
  @ApiProperty({
    example: '2026-12-12',
    description: 'The signup week: its Saturday (YYYY-MM-DD)',
  })
  @Matches(DAY, { message: 'week: YYYY-MM-DD' })
  week: string;

  @ApiProperty({ example: 1, description: 'Weeks after signup, 0…8' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(RETENTION_OFFSETS)
  n: number;

  @ApiPropertyOptional({
    example: true,
    description:
      'true (default): active in week W+n or later; false: the rest of the cohort',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}
