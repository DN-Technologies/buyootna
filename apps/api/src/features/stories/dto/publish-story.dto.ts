import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { StoryAudienceDto } from '../../business-stories/audience/story-audience.dto';
import { EARLY_ACCESS_HOURS } from '../../business-stories/early-access/early-access';
import { StoryInvestmentDto } from '../../business-stories/investment/investment.dto';
import { StoryOverlayDto } from '../../business-stories/templates/dto/story-overlay.dto';
import { StoryPollDto } from '../../business-stories/polls/story-poll.dto';

import { STORY_CAPTION_MAX } from '../stories.constants';

export class PublishStoryDto {
  @ApiPropertyOptional({ maxLength: STORY_CAPTION_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(STORY_CAPTION_MAX, { message: 'الوصف لا يتجاوز 200 حرف' })
  caption?: string;

  @ApiPropertyOptional({
    description: "One of the author's own active listings",
  })
  @IsOptional()
  @IsUUID()
  propertyId?: string;

  @ApiPropertyOptional({
    type: StoryAudienceDto,
    description:
      'Business Stories A1: who may see it (default everyone). Only with the business-stories flag on',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryAudienceDto)
  audience?: StoryAudienceDto;

  @ApiPropertyOptional({
    type: StoryPollDto,
    description:
      'Business Stories B2 «استطلاع». Only with the business-stories flag on',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryPollDto)
  poll?: StoryPollDto;

  @ApiPropertyOptional({
    description:
      'Business Stories C3: «الأسئلة» open on this story. Only with the business-stories flag on',
  })
  @IsOptional()
  @IsBoolean()
  questionsEnabled?: boolean;

  @ApiPropertyOptional({
    description:
      "Business Stories B5 «تخفيض السعر»: show the listing's price drop; the server works out the prices, and refuses when there's none. Only with the business-stories flag on",
  })
  @IsOptional()
  @IsBoolean()
  priceDrop?: boolean;

  @ApiPropertyOptional({
    enum: EARLY_ACCESS_HOURS,
    description:
      'Business Stories B7 «وصول مبكر»: the private audience has it alone for these hours, then a copy goes up for everyone. Needs a private audience; only with the business-stories flag on',
  })
  @IsOptional()
  @IsIn(EARLY_ACCESS_HOURS, {
    message: 'اختر مدة الوصول المبكر: 24 أو 48 أو 72 ساعة',
  })
  earlyAccessHours?: (typeof EARLY_ACCESS_HOURS)[number];

  @ApiPropertyOptional({
    type: StoryInvestmentDto,
    description:
      "Business Stories B8 «فرصة استثمارية»: the expected rent; needs one of the author's own active sale listings (its price is used). The yield is worked out by the server. Only with the business-stories flag on",
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryInvestmentDto)
  investment?: StoryInvestmentDto;

  @ApiPropertyOptional({
    type: StoryOverlayDto,
    description:
      "Business Stories F4 «قالب»: a title, tag and colours drawn over the story by the viewer; the price badge is the linked listing's, live. Only with the business-stories flag on",
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryOverlayDto)
  overlay?: StoryOverlayDto;

  @ApiPropertyOptional({
    description:
      "Business Stories E1 «ضمن حملة»: one of the author's own campaigns, not archived. Only with the business-stories flag on",
  })
  @IsOptional()
  @IsUUID('4', { message: 'حملة غير صالحة' })
  campaignId?: string;
}
