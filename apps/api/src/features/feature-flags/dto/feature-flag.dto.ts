import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FeatureFlagState } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateFeatureFlagDto {
  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @ApiPropertyOptional({ enum: FeatureFlagState })
  @IsOptional()
  @IsEnum(FeatureFlagState)
  state?: FeatureFlagState;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  percent?: number;

  @ApiPropertyOptional({
    type: [String],
    description: 'User IDs that always get the flag (TESTERS / PERCENT)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  testerUserIds?: string[];
}

export class CreateFeatureFlagDto extends UpdateFeatureFlagDto {
  @ApiProperty({
    example: 'company-clients-v2',
    description: 'lowercase, digits and dashes',
  })
  @IsString()
  @Matches(/^[a-z][a-z0-9-]{1,49}$/, {
    message: 'المفتاح: حروف إنجليزية صغيرة وأرقام وشرطات (2-50)',
  })
  key!: string;
}
