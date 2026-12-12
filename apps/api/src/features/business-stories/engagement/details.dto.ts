import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export const DETAILS_TOPICS = [
  'PRICE',
  'LOCATION',
  'VIEWING',
  'OTHER',
] as const;
export type DetailsTopic = (typeof DETAILS_TOPICS)[number];
export const DETAILS_NOTE_MAX = 300;

/** Business Stories C2 «اطلب تفاصيل». */
export class RequestDetailsDto {
  @ApiProperty({ enum: DETAILS_TOPICS, isArray: true })
  @IsArray()
  @ArrayMinSize(1, { message: 'اختر ما تريد معرفته' })
  @ArrayMaxSize(DETAILS_TOPICS.length)
  @IsIn(DETAILS_TOPICS, { each: true, message: 'موضوع غير صالح' })
  topics: DetailsTopic[];

  @ApiPropertyOptional({ maxLength: DETAILS_NOTE_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(DETAILS_NOTE_MAX, {
    message: `الملاحظة لا تتجاوز ${DETAILS_NOTE_MAX} حرف`,
  })
  note?: string;

  @ApiPropertyOptional({
    description:
      'Add the profile’s contact number to the message (default true)',
  })
  @IsOptional()
  @IsBoolean()
  sharePhone?: boolean;
}
