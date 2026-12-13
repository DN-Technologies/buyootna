import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** B2 «استطلاع» limits: also the app's (features/business-stories/polls). */
export const POLL_QUESTION_MAX = 80;
export const POLL_OPTION_MAX = 25;
export const POLL_OPTIONS_MIN = 2;
export const POLL_OPTIONS_MAX = 4;

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** A poll added to a story when it's published (business-stories flag). */
export class StoryPollDto {
  @ApiProperty({ maxLength: POLL_QUESTION_MAX })
  @Transform(trimmed)
  @IsString()
  @MinLength(1, { message: 'اكتب سؤال الاستطلاع' })
  @MaxLength(POLL_QUESTION_MAX, {
    message: `السؤال لا يتجاوز ${POLL_QUESTION_MAX} حرفاً`,
  })
  question: string;

  @ApiProperty({
    type: [String],
    minItems: POLL_OPTIONS_MIN,
    maxItems: POLL_OPTIONS_MAX,
  })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? (value as unknown[]).map((v) => (typeof v === 'string' ? v.trim() : v))
      : value,
  )
  @IsArray()
  @ArrayMinSize(POLL_OPTIONS_MIN, { message: 'أضف خيارين على الأقل' })
  @ArrayMaxSize(POLL_OPTIONS_MAX, {
    message: `${POLL_OPTIONS_MAX} خيارات كحد أقصى`,
  })
  @ArrayUnique({ message: 'الخيارات يجب أن تكون مختلفة' })
  @IsString({ each: true })
  @MinLength(1, { each: true, message: 'لا تترك خياراً فارغاً' })
  @MaxLength(POLL_OPTION_MAX, {
    each: true,
    message: `الخيار لا يتجاوز ${POLL_OPTION_MAX} حرفاً`,
  })
  options: string[];

  @ApiPropertyOptional({
    default: true,
    description: 'Voters see the percentages once they have voted',
  })
  @IsOptional()
  @IsBoolean()
  showResults?: boolean;
}

export class PollVoteDto {
  @ApiProperty({ minimum: 0, maximum: POLL_OPTIONS_MAX - 1 })
  @IsInt()
  @Min(0)
  @Max(POLL_OPTIONS_MAX - 1)
  option: number;
}

export class PollsQueryDto {
  @ApiProperty({
    type: [String],
    description: 'Story ids, comma-separated (up to 50)',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.split(',').filter(Boolean)
      : Array.isArray(value)
        ? (value as unknown[])
        : [],
  )
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true })
  storyIds: string[];
}

export class PollVotersQueryDto {
  @ApiPropertyOptional({ description: 'Only the voters of this answer' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === undefined || value === '' ? undefined : Number(value),
  )
  @IsInt()
  @Min(0)
  @Max(POLL_OPTIONS_MAX - 1)
  option?: number;

  @ApiPropertyOptional({ description: 'nextCursor of the previous page' })
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 30 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === undefined ? undefined : Number(value),
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
