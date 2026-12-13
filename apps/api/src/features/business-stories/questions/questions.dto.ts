import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/** C3 «الأسئلة» limits: also the app's (features/business-stories/questions). */
export const QUESTION_MAX = 300;
export const ANSWER_MAX = 500;

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class AskQuestionDto {
  @ApiProperty({ maxLength: QUESTION_MAX })
  @Transform(trimmed)
  @IsString()
  @MinLength(1, { message: 'اكتب سؤالك' })
  @MaxLength(QUESTION_MAX, {
    message: `السؤال لا يتجاوز ${QUESTION_MAX} حرف`,
  })
  body: string;
}

export const ANSWER_MODES = ['PRIVATE', 'PUBLIC'] as const;
export type AnswerMode = (typeof ANSWER_MODES)[number];

export class AnswerQuestionDto {
  @ApiProperty({
    enum: ANSWER_MODES,
    description:
      'PRIVATE: a chat message to the asker; PUBLIC: shown on the story without the asker',
  })
  @IsIn(ANSWER_MODES)
  mode: AnswerMode;

  @ApiProperty({ maxLength: ANSWER_MAX })
  @Transform(trimmed)
  @IsString()
  @MinLength(1, { message: 'اكتب الجواب' })
  @MaxLength(ANSWER_MAX, { message: `الجواب لا يتجاوز ${ANSWER_MAX} حرف` })
  answer: string;
}

/** The inbox's tabs: waiting, answered (either way), hidden. */
export const INBOX_TABS = ['PENDING', 'ANSWERED', 'HIDDEN'] as const;
export type InboxTab = (typeof INBOX_TABS)[number];

export class QuestionsInboxQueryDto {
  @ApiPropertyOptional({ enum: INBOX_TABS, default: 'PENDING' })
  @IsOptional()
  @IsIn(INBOX_TABS)
  tab?: InboxTab;

  @ApiPropertyOptional({ description: 'nextCursor of the previous page' })
  @IsOptional()
  @IsUUID()
  cursor?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === undefined ? undefined : Number(value),
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class StoryQuestionsQueryDto {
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

export class SetQuestionsDto {
  @ApiProperty({ description: '«الأسئلة» open on this story' })
  @IsBoolean()
  enabled: boolean;
}
