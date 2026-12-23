import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { OVERLAY_TEMPLATE_KEYS, TEMPLATE_LIMITS } from '../template.rules';
import { TEMPLATE_STYLES } from '../templates.data';

/** Business Stories F4: the template drawn over a story. */
export class StoryOverlayDto {
  @ApiProperty({ enum: OVERLAY_TEMPLATE_KEYS })
  @IsIn(OVERLAY_TEMPLATE_KEYS, { message: 'قالب غير صالح' })
  template!: string;

  @ApiProperty({ maxLength: TEMPLATE_LIMITS.titleMax })
  @IsString()
  @MaxLength(TEMPLATE_LIMITS.titleMax)
  title!: string;

  @ApiPropertyOptional({ maxLength: TEMPLATE_LIMITS.tagMax })
  @IsOptional()
  @IsString()
  @MaxLength(TEMPLATE_LIMITS.tagMax)
  tag?: string;

  @ApiProperty({ enum: TEMPLATE_STYLES })
  @IsIn(TEMPLATE_STYLES, { message: 'قالب غير صالح' })
  style!: (typeof TEMPLATE_STYLES)[number];

  @ApiProperty()
  @IsBoolean()
  showPrice!: boolean;
}

/** «حفظ كقالب»: one of «قوالبي». */
export class SaveTemplateDto {
  @ApiProperty({ maxLength: TEMPLATE_LIMITS.nameMax })
  @IsString()
  @MaxLength(TEMPLATE_LIMITS.nameMax)
  name!: string;

  @ApiProperty({ type: StoryOverlayDto })
  @ValidateNested()
  @Type(() => StoryOverlayDto)
  overlay!: StoryOverlayDto;
}
