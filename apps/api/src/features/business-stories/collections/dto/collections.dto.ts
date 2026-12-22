import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { CreateStoryUploadDto } from '../../../stories/dto/create-story-upload.dto';
import type { StoryUploadSlotDto } from '../../../stories/dto/story-response.dto';
import { STORY_CAPTION_MAX } from '../../../stories/stories.constants';
import { StoryAudienceDto } from '../../audience/story-audience.dto';
import { COLLECTION_LIMITS, COLLECTION_TEXT } from '../collection.rules';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** The files of a collection, in the order its stories will be shown. */
export class CreateCollectionUploadsDto {
  @ApiProperty({ type: [CreateStoryUploadDto], minItems: 2, maxItems: 10 })
  @IsArray()
  @ArrayMinSize(COLLECTION_LIMITS.minStories, {
    message: COLLECTION_TEXT.tooFew,
  })
  @ArrayMaxSize(COLLECTION_LIMITS.maxStories, {
    message: COLLECTION_TEXT.tooFew,
  })
  @ValidateNested({ each: true })
  @Type(() => CreateStoryUploadDto)
  items!: CreateStoryUploadDto[];
}

export interface CollectionUploadsView {
  collectionId: string;
  // In the order asked for
  slots: StoryUploadSlotDto[];
}

export class CollectionItemDto {
  @ApiProperty()
  @IsUUID('4', { message: 'قصة غير صالحة' })
  storyId!: string;

  @ApiProperty({ description: "One of the author's own listings" })
  @IsUUID('4', { message: 'إعلان غير صالح' })
  propertyId!: string;

  @ApiPropertyOptional({ maxLength: STORY_CAPTION_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(STORY_CAPTION_MAX)
  caption?: string;
}

export class PublishCollectionDto {
  @ApiProperty({ maxLength: COLLECTION_LIMITS.titleMax })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: COLLECTION_TEXT.titleRequired })
  @MaxLength(COLLECTION_LIMITS.titleMax)
  title!: string;

  @ApiProperty({
    type: [CollectionItemDto],
    description: 'Every story of the collection, in order',
  })
  @IsArray()
  @ArrayMinSize(COLLECTION_LIMITS.minStories, {
    message: COLLECTION_TEXT.tooFew,
  })
  @ArrayMaxSize(COLLECTION_LIMITS.maxStories, {
    message: COLLECTION_TEXT.tooFew,
  })
  @ValidateNested({ each: true })
  @Type(() => CollectionItemDto)
  items!: CollectionItemDto[];

  @ApiPropertyOptional({
    type: StoryAudienceDto,
    description: 'Shared by all its stories',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StoryAudienceDto)
  audience?: StoryAudienceDto;

  @ApiPropertyOptional({
    description: 'E1: one of its own campaigns, for all its stories',
  })
  @IsOptional()
  @IsUUID('4', { message: 'حملة غير صالحة' })
  campaignId?: string;
}
