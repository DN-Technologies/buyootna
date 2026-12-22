import {
  IsOptional,
  IsString,
  IsInt,
  Min,
  Max,
  IsEnum,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Role } from '@prisma/client';

export class AdminUsersFilterDto {
  @IsOptional()
  @IsString()
  search?: string;

  // Only these accounts (comma-separated ids, at most 100): the export of
  // the rows ticked in the table, so it goes through the audited export
  @IsOptional()
  @Matches(/^[A-Za-z0-9-]{1,64}(,[A-Za-z0-9-]{1,64}){0,99}$/)
  ids?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsString()
  status?: 'active' | 'blocked' | 'suspended';

  @IsOptional()
  @IsString()
  plan?: string;

  @IsOptional()
  @IsString()
  subscriptionPlan?: string;

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @IsOptional()
  @IsString()
  sortBy?: 'createdAt' | 'name';

  @IsOptional()
  @IsString()
  verification?: 'verified' | 'unverified' | 'pending';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  // A page is at most 100 rows; a bigger list is an export (audited)
  @Max(100)
  limit?: number = 10;
}
