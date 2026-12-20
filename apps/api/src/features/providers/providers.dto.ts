import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { RequireTermsAccepted } from '../auth/dto/terms-acceptance.dto';

/** Kuwait's six governorates, as the app's locations list names them. */
export const KUWAIT_GOVERNORATES = [
  'العاصمة',
  'حولي',
  'الفروانية',
  'مبارك الكبير',
  'الأحمدي',
  'الجهراء',
] as const;
export const ALL_GOVERNORATES = 'جميع المحافظات';
export const SERVICE_AREAS = [ALL_GOVERNORATES, ...KUWAIT_GOVERNORATES];

export const PROVIDER_BIO_MAX = 500;
export const PORTFOLIO_MAX = 10;
export const CERTIFICATES_MAX = 5;
export const EXTRA_TRADES_MAX = 2;

/** A multipart field may arrive as "true"/"false". */
const toBoolean = ({ value }: { value: unknown }) =>
  value === true || value === 'true'
    ? true
    : value === false || value === 'false'
      ? false
      : value;

/** A multipart list may arrive as one JSON string. */
const toList = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return [value];
  }
};

/**
 * The provider's profile: «البيانات الأساسية», «مجال التخصص», «الخدمات»
 * and «تفاصيل العمل». Created with the name and main trade; the rest can
 * come step by step (PATCH) until it is sent for review.
 */
export class UpdateProviderDto {
  @ApiPropertyOptional({ description: 'الاسم الكامل as on the civil ID' })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'الاسم الكامل قصير جداً' })
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ example: '1988-05-20' })
  @IsOptional()
  @IsDateString({}, { message: 'تاريخ الميلاد غير صالح' })
  dateOfBirth?: string;

  @ApiPropertyOptional({ description: 'A trade id from GET /providers/trades' })
  @IsOptional()
  @IsString()
  mainTrade?: string;

  @ApiPropertyOptional({ type: [String], description: 'Extra trade ids' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(EXTRA_TRADES_MAX, {
    message: 'يمكن اختيار تخصصين إضافيين كحد أقصى',
  })
  @IsString({ each: true })
  trades?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Service ids' })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  services?: string[];

  @ApiPropertyOptional({ type: [String], enum: SERVICE_AREAS })
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(SERVICE_AREAS.length)
  @IsIn(SERVICE_AREAS, { each: true, message: 'منطقة الخدمة غير صالحة' })
  serviceAreas?: string[];

  @ApiPropertyOptional({ minimum: 0, maximum: 60 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'سنوات الخبرة غير صالحة' })
  @Min(0)
  @Max(60)
  experienceYears?: number;

  @ApiPropertyOptional({ maxLength: PROVIDER_BIO_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(PROVIDER_BIO_MAX, { message: 'النبذة طويلة جداً' })
  bio?: string;

  @ApiPropertyOptional({ description: "As a company profile's workingHours" })
  @IsOptional()
  workingHours?: unknown;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  acceptingRequests?: boolean;
}

export class CreateProviderDto extends UpdateProviderDto {
  @RequireTermsAccepted()
  acceptTerms!: boolean;

  @ApiProperty()
  @IsString()
  @MinLength(3, { message: 'الاسم الكامل قصير جداً' })
  @MaxLength(80)
  declare name: string;

  @ApiProperty({ description: 'A trade id from GET /providers/trades' })
  @IsString()
  declare mainTrade: string;
}

/** «تحقق الهوية والتوثيق»: sent with the three photos (multipart). */
export class ProviderIdentityCheckDto {
  @ApiProperty({ description: 'الرقم المدني, 12 digits' })
  @IsString()
  @Matches(/^[0-9٠-٩\s]{12,16}$/, { message: 'الرقم المدني غير صالح' })
  civilIdNumber!: string;

  @ApiPropertyOptional({ example: '2028-01-31' })
  @IsOptional()
  @IsDateString({}, { message: 'تاريخ انتهاء البطاقة غير صالح' })
  civilIdExpiry?: string;

  @ApiProperty({
    description:
      '«أقر بأن إقامتي سارية وأنه يحق لي مزاولة هذا العمل»: must be true',
  })
  @Transform(toBoolean)
  @IsBoolean()
  declaration!: boolean;
}
