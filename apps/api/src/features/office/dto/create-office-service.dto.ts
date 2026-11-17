import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';

/** «اختر نوع الخدمة» (Figma 4494:142347). */
export const OFFICE_SERVICE_TYPES = [
  'البحث عن عقار للايجار',
  'البحث عن عقار للشراء',
  'البحث عن طلبات للبدل',
] as const;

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

  // «يجب أن لا يتخطى الوصف 100 حرف»
  @ApiProperty({ maxLength: 100 })
  @Transform(trim)
  @IsString({ message: 'وصف الخدمة مطلوب' })
  @Length(1, 100, { message: 'يجب أن لا يتخطى الوصف 100 حرف' })
  description: string;
}
