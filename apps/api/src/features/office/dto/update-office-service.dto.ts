import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
  PickType,
} from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

import { CreateOfficeServiceDto } from './create-office-service.dto';

/** «تعديل الخدمة», and its visibility switch. The type never changes. */
export class UpdateOfficeServiceDto extends PartialType(
  PickType(CreateOfficeServiceDto, ['title', 'description'] as const),
) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isHidden?: boolean;
}

/** «اخفاء جميع الخدمات», or all shown again. */
export class UpdateAllOfficeServicesDto {
  @ApiProperty()
  @IsBoolean()
  isHidden: boolean;
}
