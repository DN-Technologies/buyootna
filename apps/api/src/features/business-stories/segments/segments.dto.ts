import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const RULES_DOC =
  '{ op: "ALL" | "ANY", conditions: [{ field, … }] } (segment-rules.ts)';

/** The rules alone: «عدد العملاء» while editing. */
export class SegmentRulesDto {
  @ApiProperty({ type: Object, description: RULES_DOC })
  @IsObject({ message: 'شروط الشريحة غير صالحة' })
  rules: Record<string, unknown>;
}

export class CreateSegmentDto extends SegmentRulesDto {
  @ApiProperty({ maxLength: 40 })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اسم الشريحة مطلوب' })
  @MaxLength(40, { message: 'اسم الشريحة طويل جداً' })
  name: string;
}

export class UpdateSegmentDto {
  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اسم الشريحة مطلوب' })
  @MaxLength(40, { message: 'اسم الشريحة طويل جداً' })
  name?: string;

  @ApiPropertyOptional({ type: Object, description: RULES_DOC })
  @IsOptional()
  @IsObject({ message: 'شروط الشريحة غير صالحة' })
  rules?: Record<string, unknown>;
}
