import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

/** An office's «ادارة الاعلانات» switches. */
export class OfficeAdSettingsDto {
  @ApiProperty({ description: '«السماح بالاتصال المباشر» on all its ads' })
  allowCall: boolean;

  @ApiProperty({ description: '«اقتراب انتهاء الإعلان»' })
  notifyExpiry: boolean;

  @ApiProperty({ description: '«رسائل جديدة»' })
  notifyMessages: boolean;
}

export class UpdateOfficeAdSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  allowCall?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  notifyExpiry?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  notifyMessages?: boolean;
}
