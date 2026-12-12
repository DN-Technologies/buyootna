import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ClientListKind } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { trim } from '../../../../core/validators/trim.transform';

/** At most this many clients are added or removed in one call. */
export const MAX_BULK_CLIENTS = 200;

const COLOR = /^#[0-9A-Fa-f]{6}$/;

export class CreateClientListDto {
  @ApiProperty({ maxLength: 40 })
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اكتب اسم القائمة' })
  @MaxLength(40, { message: 'اسم القائمة طويل (40 حرفاً على الأكثر)' })
  name: string;

  @ApiPropertyOptional({ enum: ClientListKind, default: 'CUSTOM' })
  @IsOptional()
  @IsEnum(ClientListKind, { message: 'نوع القائمة غير صالح' })
  kind?: ClientListKind;

  @ApiPropertyOptional({ example: '#C9A227' })
  @IsOptional()
  @Matches(COLOR, { message: 'لون غير صالح' })
  color?: string;
}

export class UpdateClientListDto {
  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اكتب اسم القائمة' })
  @MaxLength(40, { message: 'اسم القائمة طويل (40 حرفاً على الأكثر)' })
  name?: string;

  @ApiPropertyOptional({ nullable: true, example: '#C9A227' })
  @IsOptional()
  @Matches(COLOR, { message: 'لون غير صالح' })
  color?: string;
}

export class ClientListMembersDto {
  @ApiProperty({ type: [String], maxItems: MAX_BULK_CLIENTS })
  @IsArray()
  @ArrayMinSize(1, { message: 'اختر عميلاً واحداً على الأقل' })
  @ArrayMaxSize(MAX_BULK_CLIENTS, {
    message: `${MAX_BULK_CLIENTS} عميل على الأكثر في كل مرة`,
  })
  @IsUUID('4', { each: true, message: 'عميل غير صالح' })
  clientIds: string[];
}

export class ClientListsQueryDto {
  @ApiPropertyOptional({
    description: 'Mark the lists this client (a client-book entry) is in',
  })
  @IsOptional()
  @IsUUID('4', { message: 'عميل غير صالح' })
  clientId?: string;
}
