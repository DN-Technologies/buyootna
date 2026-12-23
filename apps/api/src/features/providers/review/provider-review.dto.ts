import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** «مراجعة مقدمي الخدمة»: which applications the list shows. */
export const REVIEW_QUEUE_STATUSES = [
  'PENDING',
  'CHANGES_REQUESTED',
  'APPROVED',
  'REJECTED',
  'ALL',
] as const;
export type ReviewQueueStatus = (typeof REVIEW_QUEUE_STATUSES)[number];

export const REVIEW_REASON_MAX = 500;

/**
 * Fields the admin can send back, as the app's sign-up names them
 * (apps/mobile/src/features/providers/steps.ts FIELD_STEP). `note` is a
 * general remark.
 */
export const PROFILE_ISSUE_FIELDS = [
  'note',
  'name',
  'dateOfBirth',
  'avatar',
  'mainTrade',
  'trades',
  'services',
  'serviceAreas',
  'experienceYears',
  'bio',
  'workingHours',
  'portfolio',
] as const;
// These go on the ID check: naming one means a new check must be sent
export const ID_ISSUE_FIELDS = [
  'civilIdNumber',
  'civilIdExpiry',
  'front',
  'back',
  'selfie',
] as const;

export class ProviderReviewQueryDto {
  @ApiPropertyOptional({ enum: REVIEW_QUEUE_STATUSES, default: 'PENDING' })
  @IsOptional()
  @IsIn(REVIEW_QUEUE_STATUSES)
  status?: ReviewQueueStatus;

  @ApiPropertyOptional({ description: 'Name, phone or civil ID number' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class ProviderRequestChangesDto {
  @ApiProperty({
    description:
      '{ field -> reason }: note, profile fields, or ID fields (civilIdNumber, civilIdExpiry, front, back, selfie). At least one.',
    example: { selfie: 'الصورة غير واضحة' },
  })
  @IsObject()
  issues!: Record<string, string>;
}

export class ProviderRejectDto {
  @ApiProperty({ description: 'Why, shown to the provider' })
  @IsString()
  @MaxLength(REVIEW_REASON_MAX)
  reason!: string;
}

export const ID_IMAGE_SIDES = ['front', 'back', 'selfie'] as const;
export type IdImageSide = (typeof ID_IMAGE_SIDES)[number];
