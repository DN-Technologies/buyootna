import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { STORY_VIDEO_MAX_MS } from '../../stories/stories.constants';
import { TOUR_LIMITS, TOUR_TEXT } from './tour.rules';

/** One room on a «جولة فيديو»: where it starts and its name. */
export class TourChapterDto {
  @ApiProperty({
    description: 'Where the room starts, ms from the start',
    example: 5000,
  })
  @Type(() => Number)
  @IsInt({ message: TOUR_TEXT.time })
  @Min(0, { message: TOUR_TEXT.time })
  @Max(STORY_VIDEO_MAX_MS, { message: TOUR_TEXT.time })
  atMs!: number;

  @ApiProperty({ example: 'الصالة', maxLength: TOUR_LIMITS.maxLabel })
  @IsString({ message: TOUR_TEXT.label })
  @MaxLength(TOUR_LIMITS.maxLabel, { message: TOUR_TEXT.label })
  label!: string;
}

/** Business Stories B4 «جولة فيديو»: a video story's room chapters. */
export class StoryTourDto {
  @ApiProperty({ type: [TourChapterDto] })
  @IsArray()
  @ArrayMinSize(1, { message: TOUR_TEXT.label })
  @ArrayMaxSize(TOUR_LIMITS.maxChapters, { message: TOUR_TEXT.tooMany })
  @ValidateNested({ each: true })
  @Type(() => TourChapterDto)
  chapters!: TourChapterDto[];
}
