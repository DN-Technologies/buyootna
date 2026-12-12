import { ApiPropertyOptional } from '@nestjs/swagger';
import { CompanyClientStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { trim } from '../../../core/validators/trim.transform';
import { cleanEmail, cleanPhone } from './client-contact';

export const CLIENT_FILTERS = [
  'all',
  'active',
  'external',
  'featured',
] as const;
export type ClientFilter = (typeof CLIENT_FILTERS)[number];
export const CLIENT_SORTS = ['default', 'newest', 'oldest'] as const;
export type ClientSort = (typeof CLIENT_SORTS)[number];

// «تمييز العميل»: the colours the app offers (frame 11180-33943)
export const CLIENT_COLORS = [
  '#D12121',
  '#E69B22',
  '#FACC15',
  '#018B1B',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#15304D',
] as const;

export class ListClientsDto {
  @ApiPropertyOptional({ description: 'Name, internal name, phone or email' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: CLIENT_FILTERS, default: 'all' })
  @IsOptional()
  @IsIn(CLIENT_FILTERS, { message: 'تصفية غير صالحة' })
  filter?: ClientFilter;

  @ApiPropertyOptional({ enum: CLIENT_SORTS, default: 'default' })
  @IsOptional()
  @IsIn(CLIENT_SORTS, { message: 'ترتيب غير صالح' })
  sort?: ClientSort;

  // Business Stories A3: only this list's members
  @ApiPropertyOptional({ description: 'One of the business’s client lists' })
  @IsOptional()
  @IsUUID('4', { message: 'قائمة غير صالحة' })
  listId?: string;
}

export class CandidatesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;
}

/** «+» on a persona the company dealt with, or «اضافة عميل خارجي». */
export class AddClientDto {
  @ApiPropertyOptional({ description: 'A persona the company dealt with' })
  @IsOptional()
  @IsUUID('4', { message: 'العميل غير صالح' })
  identityId?: string;

  @ApiPropertyOptional({ description: 'Outside the app: the name' })
  @ValidateIf((o: AddClientDto) => !o.identityId)
  @Transform(trim)
  @IsString({ message: 'اسم العميل مطلوب' })
  @MinLength(1, { message: 'اسم العميل مطلوب' })
  @MaxLength(100, { message: 'اسم العميل يجب ألا يتجاوز 100 حرف' })
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(cleanPhone)
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(cleanEmail)
  @IsString()
  @MaxLength(120)
  email?: string;
}

/** The row menu: internal name + colour, status, pin. */
export class UpdateClientDto {
  @ApiPropertyOptional({ description: 'Empty clears it' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(60, { message: 'الاسم الداخلي يجب ألا يتجاوز 60 حرفاً' })
  internalName?: string;

  @ApiPropertyOptional({ enum: CLIENT_COLORS, nullable: true })
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsIn(CLIENT_COLORS, { message: 'لون غير صالح' })
  color?: string | null;

  @ApiPropertyOptional({ enum: CompanyClientStatus })
  @IsOptional()
  @IsEnum(CompanyClientStatus, { message: 'حالة غير صالحة' })
  status?: CompanyClientStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  pinned?: boolean;
}

export class ClientNoteDto {
  @Transform(trim)
  @IsString({ message: 'العنوان مطلوب' })
  @MinLength(1, { message: 'العنوان مطلوب' })
  @MaxLength(80, { message: 'العنوان يجب ألا يتجاوز 80 حرفاً' })
  title: string;

  @Transform(trim)
  @IsString({ message: 'التفاصيل مطلوبة' })
  @MinLength(1, { message: 'التفاصيل مطلوبة' })
  @MaxLength(2000, { message: 'التفاصيل يجب ألا تتجاوز 2000 حرف' })
  body: string;

  @ApiPropertyOptional({ description: 'The request the note is about' })
  @IsOptional()
  @IsUUID('4', { message: 'الطلب غير صالح' })
  requestId?: string;
}
