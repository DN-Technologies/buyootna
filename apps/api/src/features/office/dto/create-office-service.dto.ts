import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';

/** «نوع الخدمة» (Figma 11104:62129). */
export const OFFICE_SERVICE_TYPES = [
  'البحث عن عقار للايجار',
  'البحث عن عقار للبيع',
  'البحث عن عقار للبدل',
  // The names before: app builds that haven't updated yet still send them
  'البحث عن عقار للشراء',
  'البحث عن طلبات للبدل',
] as const;

export const OFFICE_SERVICE_DESCRIPTION_MAX = 200;

// An office's services share the companies' table under one specialty
export const OFFICE_SERVICE_SPECIALTY = 'عقاري';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** An office's «إضافة خدمة» (Figma 4494:142055). */
export class CreateOfficeServiceDto {
  @ApiProperty({ enum: OFFICE_SERVICE_TYPES })
  @IsIn(OFFICE_SERVICE_TYPES, { message: 'نوع الخدمة غير صالح' })
  type: string;

  @ApiProperty({ example: 'طلب تنسيق وتبادل عقاري', maxLength: 60 })
  @Transform(trim)
  @IsString({ message: 'عنوان الخدمة مطلوب' })
  @Length(1, 60, { message: 'عنوان الخدمة بين 1 و60 حرفاً' })
  title: string;

  @ApiProperty({ maxLength: OFFICE_SERVICE_DESCRIPTION_MAX })
  @Transform(trim)
  @IsString({ message: 'وصف الخدمة مطلوب' })
  @Length(1, OFFICE_SERVICE_DESCRIPTION_MAX, {
    message: `وصف الخدمة بين 1 و${OFFICE_SERVICE_DESCRIPTION_MAX} حرف`,
  })
  description: string;
}
