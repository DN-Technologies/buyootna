import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** GET /admin/audit: the new audit log, filtered on the server. */
export class AdminAuditFilterDto {
  @ApiPropertyOptional({ description: 'The admin who acted (user id)' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  actorUserId?: string;

  @ApiPropertyOptional({ example: 'USERS_EXPORTED' })
  @IsOptional()
  @Matches(/^[A-Z][A-Z0-9_]{1,63}$/)
  action?: string;

  @ApiPropertyOptional({ example: 'USER' })
  @IsOptional()
  @Matches(/^[A-Z][A-Z0-9_]{1,63}$/)
  targetType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  targetId?: string;

  @ApiPropertyOptional({ description: 'The account the action was about' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  targetUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  ip?: string;

  @ApiPropertyOptional({ description: 'From this time (inclusive), ISO 8601' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({ description: 'Up to this time (exclusive), ISO 8601' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
