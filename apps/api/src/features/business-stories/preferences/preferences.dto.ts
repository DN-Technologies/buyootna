import { ApiPropertyOptional } from '@nestjs/swagger';
import { PropertyCategory } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** What a client wants to do: buy, rent or swap. */
export const PREFERENCE_INTENTS = ['SALE', 'RENT', 'EXCHANGE'] as const;
export type PreferenceIntent = (typeof PREFERENCE_INTENTS)[number];

/** Enough choices for any client; keeps the form and matching small. */
export const MAX_PREFERENCE_CHOICES = 20;

/**
 * D1: what a business notes one of its clients wants. Every field is
 * optional (empty = any); the whole record is replaced on each save.
 */
export class ClientPreferenceDto {
  @ApiPropertyOptional({ enum: PREFERENCE_INTENTS, nullable: true })
  @IsOptional()
  @IsIn(PREFERENCE_INTENTS, { message: 'نوع العرض غير صالح' })
  intent?: PreferenceIntent | null;

  @ApiPropertyOptional({ enum: PropertyCategory, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_PREFERENCE_CHOICES)
  @IsEnum(PropertyCategory, { each: true, message: 'نوع العقار غير صالح' })
  categories?: PropertyCategory[];

  @ApiPropertyOptional({ type: [String], description: 'Governorate ids' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_PREFERENCE_CHOICES)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  governorateIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Area ids' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_PREFERENCE_CHOICES)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  areaIds?: string[];

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1e10)
  budgetMin?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1e10)
  budgetMax?: number | null;

  @ApiPropertyOptional({ nullable: true, description: 'Fewest rooms' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  bedsMin?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(300, { message: 'الملاحظات طويلة جداً' })
  notes?: string | null;
}
