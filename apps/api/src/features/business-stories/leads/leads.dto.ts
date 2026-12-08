import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeadStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** The stages a person sets by hand (C4); the rest come from events. */
export const MANUAL_LEAD_STATUSES = ['QUALIFIED', 'CONVERTED', 'LOST'] as const;
export type ManualLeadStatus = (typeof MANUAL_LEAD_STATUSES)[number];

export class ListLeadsQueryDto {
  @ApiPropertyOptional({
    enum: LeadStatus,
    description: 'One stage; all when left out',
  })
  @IsOptional()
  @IsIn(Object.values(LeadStatus))
  status?: LeadStatus;

  @ApiPropertyOptional({ description: 'The last lead of the previous page' })
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class SetLeadStatusDto {
  @ApiProperty({ enum: MANUAL_LEAD_STATUSES })
  @IsIn(MANUAL_LEAD_STATUSES)
  status!: ManualLeadStatus;

  @ApiPropertyOptional({
    maxLength: 500,
    description: 'Why (e.g. a lost reason)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
