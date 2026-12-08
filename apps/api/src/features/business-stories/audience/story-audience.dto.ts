import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsUUID,
} from 'class-validator';

export const STORY_AUDIENCE_MODES = [
  'EVERYONE',
  'ALL_CLIENTS',
  'SELECTED',
] as const;
export type StoryAudienceMode = (typeof STORY_AUDIENCE_MODES)[number];

/** Chosen clients per story; a list brings its members on top. */
export const STORY_AUDIENCE_MAX_CLIENTS = 500;
export const STORY_AUDIENCE_MAX_LISTS = 50;

/**
 * Who a story is for (Business Stories A1). EVERYONE is today's story;
 * ALL_CLIENTS is every client in the business's book who has the app;
 * SELECTED is the chosen clients plus the members of the chosen lists.
 */
export class StoryAudienceDto {
  @ApiProperty({ enum: STORY_AUDIENCE_MODES })
  @IsIn(STORY_AUDIENCE_MODES, { message: 'جمهور غير صالح' })
  mode: StoryAudienceMode;

  @ApiPropertyOptional({
    type: [String],
    maxItems: STORY_AUDIENCE_MAX_CLIENTS,
    description: 'SELECTED: client-book entries (CompanyClient ids)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(STORY_AUDIENCE_MAX_CLIENTS, {
    message: `${STORY_AUDIENCE_MAX_CLIENTS} عميل على الأكثر`,
  })
  @IsUUID('4', { each: true, message: 'عميل غير صالح' })
  clientIds?: string[];

  @ApiPropertyOptional({
    type: [String],
    maxItems: STORY_AUDIENCE_MAX_LISTS,
    description: "SELECTED: the business's client lists",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(STORY_AUDIENCE_MAX_LISTS, {
    message: `${STORY_AUDIENCE_MAX_LISTS} قائمة على الأكثر`,
  })
  @IsUUID('4', { each: true, message: 'قائمة غير صالحة' })
  listIds?: string[];
}
