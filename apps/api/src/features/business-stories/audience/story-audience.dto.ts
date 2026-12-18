import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsUUID,
  ValidateNested,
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
/** A2: «شرائح ذكية» per story. */
export const STORY_AUDIENCE_MAX_SEGMENTS = 20;

/** A4 «استثناء»: clients and lists left out, whatever brought them in. */
export class StoryAudienceExcludeDto {
  @ApiPropertyOptional({
    type: [String],
    maxItems: STORY_AUDIENCE_MAX_CLIENTS,
    description: 'Client-book entries (CompanyClient ids) to leave out',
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
    description: "The business's client lists whose members are left out",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(STORY_AUDIENCE_MAX_LISTS, {
    message: `${STORY_AUDIENCE_MAX_LISTS} قائمة على الأكثر`,
  })
  @IsUUID('4', { each: true, message: 'قائمة غير صالحة' })
  listIds?: string[];
}

/**
 * Who a story is for (Business Stories A1). EVERYONE is today's story;
 * ALL_CLIENTS is every client in the business's book who has the app;
 * SELECTED is the chosen clients plus the members of the chosen lists and
 * the clients the chosen segments (A2) take in at that moment.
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

  @ApiPropertyOptional({
    type: [String],
    maxItems: STORY_AUDIENCE_MAX_SEGMENTS,
    description:
      "SELECTED: the business's smart segments (A2), worked out at publish",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(STORY_AUDIENCE_MAX_SEGMENTS, {
    message: `${STORY_AUDIENCE_MAX_SEGMENTS} شريحة على الأكثر`,
  })
  @IsUUID('4', { each: true, message: 'شريحة غير صالحة' })
  segmentIds?: string[];

  @ApiPropertyOptional({
    type: () => StoryAudienceExcludeDto,
    description:
      'A4: left out of ALL_CLIENTS or SELECTED; an exclusion always wins',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryAudienceExcludeDto)
  exclude?: StoryAudienceExcludeDto;
}
