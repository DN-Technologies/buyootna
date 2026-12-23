import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { trim } from '../../../../core/validators/trim.transform';
import { StoryAudienceDto } from '../../audience/story-audience.dto';
import { CAMPAIGN_LIMITS } from '../campaign.rules';
import { CAMPAIGN_ACTIONS, type CampaignAction } from '../campaign-states';

/**
 * Business Stories E1: a campaign's name, description, listings, the
 * audience its stories start from, and its dates. On update, a field left
 * out stays; null clears description, audience and dates.
 */
export class CampaignFieldsDto {
  @ApiPropertyOptional({
    maxLength: CAMPAIGN_LIMITS.descriptionMax,
    nullable: true,
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(CAMPAIGN_LIMITS.descriptionMax, {
    message: `وصف الحملة طويل (${CAMPAIGN_LIMITS.descriptionMax} حرف على الأكثر)`,
  })
  description?: string | null;

  @ApiPropertyOptional({
    type: [String],
    maxItems: CAMPAIGN_LIMITS.maxListings,
    description: "The business's own active listings",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(CAMPAIGN_LIMITS.maxListings, {
    message: `${CAMPAIGN_LIMITS.maxListings} إعلاناً على الأكثر في الحملة`,
  })
  @IsUUID('4', { each: true, message: 'إعلان غير صالح' })
  propertyIds?: string[];

  @ApiPropertyOptional({
    type: StoryAudienceDto,
    nullable: true,
    description:
      'Who its stories go to by default (the composer starts from it); null or EVERYONE = everyone',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryAudienceDto)
  audience?: StoryAudienceDto | null;

  @ApiPropertyOptional({ example: '2026-12-25T00:00:00.000Z', nullable: true })
  @IsOptional()
  @IsISO8601({ strict: true }, { message: 'تاريخ بداية الحملة غير صالح' })
  startsAt?: string | null;

  @ApiPropertyOptional({ example: '2027-01-15T00:00:00.000Z', nullable: true })
  @IsOptional()
  @IsISO8601({ strict: true }, { message: 'تاريخ نهاية الحملة غير صالح' })
  endsAt?: string | null;
}

export class CreateCampaignDto extends CampaignFieldsDto {
  @ApiProperty({ maxLength: CAMPAIGN_LIMITS.nameMax, example: 'عروض الشتاء' })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اكتب اسم الحملة' })
  @MaxLength(CAMPAIGN_LIMITS.nameMax, {
    message: `اسم الحملة طويل (${CAMPAIGN_LIMITS.nameMax} حرفاً على الأكثر)`,
  })
  name!: string;
}

export class UpdateCampaignDto extends CampaignFieldsDto {
  @ApiPropertyOptional({ maxLength: CAMPAIGN_LIMITS.nameMax })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اكتب اسم الحملة' })
  @MaxLength(CAMPAIGN_LIMITS.nameMax, {
    message: `اسم الحملة طويل (${CAMPAIGN_LIMITS.nameMax} حرفاً على الأكثر)`,
  })
  name?: string;
}

/** E3: what to do to the campaign. */
export class CampaignActionDto {
  @ApiProperty({ enum: CAMPAIGN_ACTIONS })
  @IsIn(CAMPAIGN_ACTIONS, { message: 'إجراء غير صالح' })
  action!: CampaignAction;
}
